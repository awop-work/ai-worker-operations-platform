use flate2::read::GzDecoder;
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::{
    collections::{BTreeMap, BTreeSet},
    fs,
    io::{Read, Write},
    path::Path,
};

const REPOSITORY: &str = "awop-work/awop-control-plane";
const PAYLOAD: [&str; 5] = [
    "README.md",
    "operations.json",
    "bin/awop-control-plane",
    "bin/awop-db",
    "prisma/migrations/migration_lock.toml",
];

fn hash(bytes: &[u8]) -> String {
    format!("{:x}", Sha256::digest(bytes))
}

fn release_digest(archive: &[u8], unit: &[u8]) -> String {
    let mut hasher = Sha256::new();
    for (name, bytes) in [("application.tar.gz", archive), ("service.unit", unit)] {
        hasher.update(name);
        hasher.update([0]);
        hasher.update(bytes.len().to_string());
        hasher.update([0]);
        hasher.update(bytes);
        hasher.update([0]);
    }
    format!("{:x}", hasher.finalize())
}

fn lower_hex(value: &str, n: usize) -> bool {
    value.len() == n
        && value
            .bytes()
            .all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b))
}

// Mirrors record_release for the Rust control plane. Missing properties are omitted
// just as JSON.stringify omits JavaScript undefined values.
fn release_record(
    environment: &str,
    manifest: &Value,
    variables: &BTreeMap<String, String>,
    recorded_at: &str,
) -> Result<Value, String> {
    if !matches!(environment, "staging" | "production") {
        return Err("Release environment must be staging or production.".into());
    }
    let env = |name: &str| variables.get(name).map(|s| Value::String(s.clone()));
    let parsed = |name: &str, fallback: &str| -> Result<Value, String> {
        serde_json::from_str(variables.get(name).map_or(fallback, String::as_str))
            .map_err(|error| format!("Invalid {name}: {error}"))
    };
    let mut stages = serde_json::Map::new();
    for entry in variables
        .get("STAGE_RESULTS")
        .map_or("", String::as_str)
        .split('\n')
        .filter(|entry| !entry.is_empty())
    {
        // JavaScript slice(0, -1) drops the last character when no colon exists.
        let (name, status) = match entry.split_once(':') {
            Some(pair) => pair,
            None => (
                entry.strip_suffix(entry.chars().last().unwrap()).unwrap(),
                entry,
            ),
        };
        stages.insert(name.to_string(), json!(status));
    }
    let previous = variables
        .get("PREVIOUS_RELEASE_ID")
        .filter(|s| !s.is_empty())
        .map_or(Value::Null, |s| json!(s));
    let compatible = match variables
        .get("PRIOR_SCHEMA_COMPATIBILITY")
        .map(String::as_str)
    {
        Some("true") => json!(true),
        Some("false") => json!(false),
        _ => Value::Null,
    };
    let mut migration = json!({
        "compatibility": { "verification": { "status": "unverified", "evidence": [] } },
        "pendingMigrations": parsed("PENDING_MIGRATIONS_JSON", "[]")?,
        "appliedMigrations": parsed("APPLIED_MIGRATIONS_JSON", r#"{"status":"unknown","names":[]}"#)?,
        "previousReleaseId": previous,
        "priorAndTargetReleaseCompatible": compatible,
        "compatibilityWindow": "Prior/target compatibility remains unverified. With pending forward Migrations, the prior service stops first to prevent old writes receiving the new PENDING default before switch; the Migration initializes existing bindings as ACCEPTED.",
        "newSchemaDependencySwitch": "when a pending forward Migration is applied, before the target application is switched",
        "oldSchemaRemovalCondition": "after the old application and runners no longer write to the target schema and reads and writes have switched"
    });
    if let Some(value) = env("MIGRATION_COMPATIBILITY") {
        migration["compatibility"]["declaration"] = value;
    }
    for (key, name) in [
        ("preMigrationStatus", "PRE_MIGRATION_STATUS"),
        ("postMigrationStatus", "POST_MIGRATION_STATUS"),
        ("preflightMigrationStatus", "PREFLIGHT_MIGRATION_STATUS"),
        ("priorServiceStopStatus", "PRIOR_SERVICE_STOP_STATUS"),
    ] {
        if let Some(value) = env(name) {
            migration[key] = value;
        }
    }
    let mut rollback = serde_json::Map::new();
    for (key, name) in [
        ("status", "ROLLBACK_STATUS"),
        ("reason", "ROLLBACK_REASON"),
        ("healthStatus", "ROLLBACK_HEALTH_STATUS"),
        ("schemaStatus", "ROLLBACK_SCHEMA_STATUS"),
    ] {
        if let Some(value) = env(name) {
            rollback.insert(key.into(), value);
        }
    }
    let mut result = json!({"schemaVersion": 1, "environment": environment});
    for (key, name) in [
        ("status", "DEPLOYMENT_STATUS"),
        ("currentStage", "CURRENT_STAGE"),
    ] {
        if let Some(value) = env(name) {
            result[key] = value;
        }
    }
    for key in ["releaseId", "sourceReleaseId", "artifactDigest"] {
        if let Some(value) = manifest.get(key) {
            result[key] = value.clone();
        }
    }
    if manifest.get("runtime").and_then(Value::as_str) == Some("rust") {
        result["runtime"] = json!("rust");
        if let Some(value) = manifest.get("stagingRelease") {
            result["stagingRelease"] = value.clone();
        } else if environment == "production" {
            if let Some(value) = manifest.get("builtFromCommit") {
                result["builtFromCommit"] = value.clone();
            }
        }
    }
    for key in [
        "target",
        "application",
        "workflowRunId",
        "workflowRunAttempt",
    ] {
        if let Some(value) = manifest.get(key) {
            result[key] = value.clone();
        }
    }
    result["previousReleaseId"] = previous;
    result["build"] = json!({"status": "succeeded"});
    if let Some(value) = manifest.get("workflowRunId") {
        result["build"]["workflowRunId"] = value.clone();
    }
    result["migration"] = migration;
    result["rollback"] = Value::Object(rollback);
    result["stages"] = Value::Object(stages);
    result["recordedAt"] = json!(recorded_at);
    Ok(result)
}

pub fn write_release_record(args: &[String], input: impl Read) -> Result<(), String> {
    let [environment] = args else {
        return Err("A release environment is required; provide manifest JSON on stdin.".into());
    };
    let manifest: Value = serde_json::from_reader(input)
        .map_err(|error| format!("Invalid manifest JSON: {error}"))?;
    if manifest["target"] != "control-plane" || manifest["runtime"] != "rust" {
        return Err("Expected a Rust Control Plane release manifest.".into());
    }
    let variables = [
        "DEPLOYMENT_STATUS",
        "CURRENT_STAGE",
        "PRE_MIGRATION_STATUS",
        "POST_MIGRATION_STATUS",
        "APPLIED_MIGRATIONS_JSON",
        "PRIOR_SERVICE_STOP_STATUS",
        "ROLLBACK_STATUS",
        "ROLLBACK_REASON",
        "ROLLBACK_HEALTH_STATUS",
        "ROLLBACK_SCHEMA_STATUS",
        "PRIOR_SCHEMA_COMPATIBILITY",
        "PREFLIGHT_MIGRATION_STATUS",
        "PENDING_MIGRATIONS_JSON",
        "MIGRATION_COMPATIBILITY",
        "PREVIOUS_RELEASE_ID",
        "STAGE_RESULTS",
    ]
    .into_iter()
    .filter_map(|name| {
        std::env::var(name)
            .ok()
            .map(|value| (name.to_owned(), value))
    })
    .collect();
    let now: chrono::DateTime<chrono::Utc> = std::time::SystemTime::now().into();
    let recorded_at = now.to_rfc3339_opts(chrono::SecondsFormat::Millis, true);
    let result = release_record(environment, &manifest, &variables, &recorded_at)?;
    println!(
        "{}",
        serde_json::to_string_pretty(&result).map_err(|error| error.to_string())?
    );
    Ok(())
}

#[cfg(test)]
mod release_record_tests {
    use super::*;

    #[test]
    fn staging_success_without_migrations_matches_record_contract() {
        let manifest = json!({"releaseId":"r1", "sourceReleaseId":"s1", "artifactDigest":"sha", "runtime":"rust", "target":"control-plane", "application":"app", "workflowRunId":"42", "workflowRunAttempt":"1", "builtFromCommit":"ignored"});
        let vars = BTreeMap::from([
            ("DEPLOYMENT_STATUS".into(), "succeeded".into()),
            ("CURRENT_STAGE".into(), "health".into()),
            ("MIGRATION_COMPATIBILITY".into(), "expand-compatible".into()),
            ("PRE_MIGRATION_STATUS".into(), "succeeded".into()),
            ("POST_MIGRATION_STATUS".into(), "succeeded".into()),
            ("PREFLIGHT_MIGRATION_STATUS".into(), "succeeded".into()),
            (
                "APPLIED_MIGRATIONS_JSON".into(),
                r#"{"status":"none","names":[]}"#.into(),
            ),
            ("PRIOR_SERVICE_STOP_STATUS".into(), "not-required".into()),
            ("ROLLBACK_STATUS".into(), "not-required".into()),
            ("ROLLBACK_REASON".into(), "not-required".into()),
            ("ROLLBACK_HEALTH_STATUS".into(), "not-checked".into()),
            ("ROLLBACK_SCHEMA_STATUS".into(), "not-checked".into()),
            (
                "STAGE_RESULTS".into(),
                "preflight:succeeded\nbuild:succeeded\nhealth:succeeded".into(),
            ),
        ]);
        let result =
            release_record("staging", &manifest, &vars, "2026-01-02T03:04:05.006Z").unwrap();
        assert_eq!(
            result,
            json!({
                "schemaVersion":1,"environment":"staging","status":"succeeded","currentStage":"health",
                "releaseId":"r1","sourceReleaseId":"s1","artifactDigest":"sha","runtime":"rust","target":"control-plane",
                "application":"app","workflowRunId":"42","workflowRunAttempt":"1","previousReleaseId":null,
                "build":{"status":"succeeded","workflowRunId":"42"},
                "migration":{"compatibility":{"declaration":"expand-compatible","verification":{"status":"unverified","evidence":[]}},
                    "preMigrationStatus":"succeeded","postMigrationStatus":"succeeded","preflightMigrationStatus":"succeeded",
                    "pendingMigrations":[],"appliedMigrations":{"status":"none","names":[]},"previousReleaseId":null,
                    "priorAndTargetReleaseCompatible":null,"priorServiceStopStatus":"not-required",
                    "compatibilityWindow":"Prior/target compatibility remains unverified. With pending forward Migrations, the prior service stops first to prevent old writes receiving the new PENDING default before switch; the Migration initializes existing bindings as ACCEPTED.",
                    "newSchemaDependencySwitch":"when a pending forward Migration is applied, before the target application is switched",
                    "oldSchemaRemovalCondition":"after the old application and runners no longer write to the target schema and reads and writes have switched"},
                "rollback":{"status":"not-required","reason":"not-required","healthStatus":"not-checked","schemaStatus":"not-checked"},
                "stages":{"preflight":"succeeded","build":"succeeded","health":"succeeded"},"recordedAt":"2026-01-02T03:04:05.006Z"
            })
        );
    }

    #[test]
    fn production_failure_with_migration_and_stopped_rollback() {
        let mut manifest =
            json!({"runtime":"rust","target":"control-plane","builtFromCommit":"abc"});
        let vars = BTreeMap::from([
            ("DEPLOYMENT_STATUS".into(), "failed".into()),
            ("CURRENT_STAGE".into(), "migration".into()),
            ("PENDING_MIGRATIONS_JSON".into(), r#"["m1"]"#.into()),
            (
                "APPLIED_MIGRATIONS_JSON".into(),
                r#"{"status":"applied","names":["m1"]}"#.into(),
            ),
            ("PREVIOUS_RELEASE_ID".into(), "old".into()),
            ("PRIOR_SCHEMA_COMPATIBILITY".into(), "unknown".into()),
            ("PRIOR_SERVICE_STOP_STATUS".into(), "succeeded".into()),
            ("ROLLBACK_STATUS".into(), "stopped".into()),
            ("ROLLBACK_REASON".into(), "schema-unverified".into()),
            (
                "STAGE_RESULTS".into(),
                "build:succeeded\nmigration:failed".into(),
            ),
        ]);
        let result =
            release_record("production", &manifest, &vars, "2026-01-02T03:04:05.006Z").unwrap();
        assert_eq!(result["builtFromCommit"], "abc");
        assert_eq!(result["status"], "failed");
        assert_eq!(result["migration"]["pendingMigrations"], json!(["m1"]));
        assert_eq!(
            result["migration"]["appliedMigrations"],
            json!({"status":"applied","names":["m1"]})
        );
        assert_eq!(result["migration"]["previousReleaseId"], "old");
        assert!(result["migration"]["priorAndTargetReleaseCompatible"].is_null());
        assert_eq!(result["migration"]["priorServiceStopStatus"], "succeeded");
        assert_eq!(
            result["rollback"],
            json!({"status":"stopped","reason":"schema-unverified"})
        );
        assert_eq!(
            result["stages"],
            json!({"build":"succeeded","migration":"failed"})
        );
        manifest["stagingRelease"] = Value::Null;
        let result = release_record("production", &manifest, &vars, "time").unwrap();
        assert!(result.get("stagingRelease").unwrap().is_null());
        assert!(result.get("builtFromCommit").is_none());
        let staging = release_record("staging", &manifest, &vars, "time").unwrap();
        assert!(staging.get("stagingRelease").unwrap().is_null());
    }

    #[test]
    fn compatibility_and_rollback_outcomes_are_preserved() {
        let manifest = json!({"runtime":"rust","target":"control-plane"});
        for (environment, status, compatibility, expected) in [
            ("staging", "failed", "true", true),
            ("production", "succeeded", "false", false),
        ] {
            let vars = BTreeMap::from([
                ("DEPLOYMENT_STATUS".into(), status.into()),
                ("PRIOR_SCHEMA_COMPATIBILITY".into(), compatibility.into()),
                ("ROLLBACK_STATUS".into(), "succeeded".into()),
                ("ROLLBACK_HEALTH_STATUS".into(), "succeeded".into()),
            ]);
            let result = release_record(environment, &manifest, &vars, "time").unwrap();
            assert_eq!(result["status"], status);
            assert_eq!(
                result["migration"]["priorAndTargetReleaseCompatible"],
                expected
            );
            assert_eq!(result["rollback"]["status"], "succeeded");
            assert_eq!(result["rollback"]["healthStatus"], "succeeded");
            assert_eq!(
                result["migration"]["appliedMigrations"],
                json!({"status":"unknown","names":[]})
            );
        }
    }
}

pub fn validate_configuration(args: &[String]) -> Result<(), String> {
    let [environment, path] = args else {
        return Err("An environment and release configuration file are required.".into());
    };
    check_configuration(environment, &record(Path::new(path))?)
}

fn check_configuration(environment: &str, release: &Value) -> Result<(), String> {
    let (public_base_url, branch) = match environment {
        "staging" => ("https://stg.awop.app", "develop"),
        "production" => ("https://awop.app", "main"),
        _ => return Err("Release environment must be staging or production.".into()),
    };
    let label = format!("deployment/{environment}/release.json");
    if release["schemaVersion"].as_f64() != Some(2.0) {
        return Err(format!("{label} schemaVersion must be 2."));
    }
    if release["environment"].as_str() != Some(environment) {
        return Err(format!("{label} environment must be {environment}."));
    }
    if release["publicBaseUrl"].as_str() != Some(public_base_url) {
        return Err(format!("{label} publicBaseUrl must be {public_base_url}."));
    }
    for (key, repository) in [("web", "awop-work/awop-web"), ("controlPlane", REPOSITORY)] {
        if release[key]["repository"].as_str() != Some(repository) {
            return Err(format!("{key}.repository must be {repository}."));
        }
        if release[key]["branch"].as_str() != Some(branch) {
            return Err(format!("{key}.branch must be {branch}."));
        }
    }
    if release["controlPlane"]["migrationCompatibility"].as_str() != Some("expand-compatible") {
        return Err("controlPlane.migrationCompatibility must be expand-compatible.".into());
    }
    Ok(())
}

fn notification_target(
    release: &Value,
    repository: &str,
    sha: &str,
    hint: &str,
) -> Result<&'static str, String> {
    if repository.is_empty() || !lower_hex(sha, 40) {
        return Err("A source repository and full merge commit SHA are required.".into());
    }
    let target = if release["controlPlane"]["repository"].as_str() == Some(repository) {
        "control-plane"
    } else if release["web"]["repository"].as_str() == Some(repository) {
        "web"
    } else {
        return Err("Unsupported source repository.".into());
    };
    if !hint.is_empty() && hint != target {
        return Err("The notification target does not match its source repository.".into());
    }
    Ok(target)
}

pub fn resolve_notification(args: &[String]) -> Result<(), String> {
    let (path, source_mode) = match args {
        [path] => (path, false),
        [path, mode] if mode == "--source" => (path, true),
        _ => return Err("A release configuration file and optional --source are required.".into()),
    };
    let release = record(Path::new(path))?;
    let repository = std::env::var("SOURCE_REPOSITORY").unwrap_or_default();
    let sha = std::env::var("SOURCE_SHA").unwrap_or_default();
    let hint = std::env::var("DEPLOY_TARGET").unwrap_or_default();
    let target = notification_target(&release, &repository, &sha, &hint)?;
    if source_mode {
        if hint != target {
            return Err("A matching matrix target is required.".into());
        }
        print!("{}", notification_source(&release, target)?);
    } else {
        println!("targets=[\"{target}\"]");
    }
    Ok(())
}

fn notification_source(release: &Value, target: &str) -> Result<String, String> {
    let entry = &release[if target == "web" {
        "web"
    } else {
        "controlPlane"
    }];
    let field = |value: &Value| {
        value
            .as_str()
            .filter(|s| !s.is_empty() && !s.chars().any(char::is_control))
            .map(str::to_owned)
            .ok_or_else(|| "Invalid release configuration field.".to_string())
    };
    let repository = field(&entry["repository"])?;
    let branch = field(&entry["branch"])?;
    let compatibility = field(&release["controlPlane"]["migrationCompatibility"])?;
    let url = field(&release["publicBaseUrl"])?;
    let runtime = if target == "web" { "node" } else { "rust" };
    Ok(format!(
        "runtime={runtime}\nrepository={repository}\nref={branch}\nbranch={branch}\nmigration_compatibility={compatibility}\npublic_base_url={url}\n"
    ))
}

#[cfg(test)]
mod notification_tests {
    use super::*;

    #[test]
    fn release_configuration_checks_both_environment_contracts() {
        let staging: Value =
            serde_json::from_str(include_str!("../../../deployment/staging/release.json")).unwrap();
        let production: Value =
            serde_json::from_str(include_str!("../../../deployment/production/release.json"))
                .unwrap();
        assert_eq!(check_configuration("staging", &staging), Ok(()));
        assert_eq!(check_configuration("production", &production), Ok(()));
        assert!(check_configuration("staging", &production).is_err());
        assert!(check_configuration("production", &staging).is_err());
        assert!(check_configuration("other", &staging).is_err());

        for (pointer, changed) in [
            ("/schemaVersion", json!("2")),
            ("/publicBaseUrl", json!("http://stg.awop.app")),
            ("/web/repository", json!("different/web")),
            ("/web/branch", json!("main")),
            ("/controlPlane/repository", json!("different/control-plane")),
            ("/controlPlane/branch", json!("main")),
            (
                "/controlPlane/migrationCompatibility",
                json!("incompatible"),
            ),
        ] {
            let mut invalid = staging.clone();
            *invalid.pointer_mut(pointer).unwrap() = changed;
            assert!(
                check_configuration("staging", &invalid).is_err(),
                "{pointer}"
            );
        }
    }

    #[test]
    fn resolves_each_environment_and_rejects_invalid_notifications() {
        for source in [
            include_str!("../../../deployment/staging/release.json"),
            include_str!("../../../deployment/production/release.json"),
        ] {
            let release: Value = serde_json::from_str(source).unwrap();
            let sha = "a".repeat(40);
            for (repository, target) in [
                ("awop-work/awop-web", "web"),
                ("awop-work/awop-control-plane", "control-plane"),
            ] {
                assert_eq!(
                    notification_target(&release, repository, &sha, ""),
                    Ok(target)
                );
                assert_eq!(
                    notification_target(&release, repository, &sha, target),
                    Ok(target)
                );
                assert!(notification_target(&release, repository, &sha, "wrong").is_err());
            }
            for invalid in ["", "abc", &"A".repeat(40), &"g".repeat(40), &"a".repeat(41)] {
                assert!(notification_target(&release, "awop-work/awop-web", invalid, "").is_err());
            }
            assert!(notification_target(&release, "", &sha, "").is_err());
            assert!(notification_target(&release, "unregistered/repository", &sha, "").is_err());
            for (section, key) in [
                ("web", "repository"),
                ("web", "branch"),
                ("controlPlane", "migrationCompatibility"),
            ] {
                let mut invalid = release.clone();
                invalid[section][key] = json!("valid\ninjected=value");
                assert!(notification_source(&invalid, "web").is_err());
            }
            let mut invalid = release.clone();
            invalid["publicBaseUrl"] = json!("");
            assert!(notification_source(&invalid, "web").is_err());
        }
    }
}

fn run_number(value: &str) -> bool {
    !value.is_empty() && !value.starts_with('0') && value.bytes().all(|b| b.is_ascii_digit())
}

fn valid_name(name: &str) -> bool {
    !name.is_empty()
        && name
            .bytes()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, b'_' | b'-'))
}

fn migration(path: &str) -> Option<&str> {
    path.strip_prefix("prisma/migrations/")?
        .strip_suffix("/migration.sql")
        .filter(|name| valid_name(name))
}

fn directory(path: &str) -> bool {
    let path = path.trim_end_matches('/');
    matches!(path, "" | "bin" | "prisma" | "prisma/migrations")
        || path
            .strip_prefix("prisma/migrations/")
            .is_some_and(valid_name)
}

fn inspect(bytes: &[u8]) -> Result<BTreeMap<String, String>, String> {
    // Read members directly. Archives never supply destination paths on the host.
    let mut archive = tar::Archive::new(GzDecoder::new(bytes));
    let mut seen = BTreeSet::new();
    let mut hashes = BTreeMap::new();
    let mut migrations = BTreeMap::new();
    let mut manifest = Value::Null;
    let corrupt = "Invalid Rust release archive";
    for item in archive.entries().map_err(|_| corrupt)? {
        let mut item = item.map_err(|_| corrupt)?;
        let raw = item.path_bytes();
        let path = std::str::from_utf8(&raw)
            .map_err(|_| corrupt)?
            .strip_prefix("./")
            .ok_or(corrupt)?
            .to_owned();
        if !seen.insert(path.clone()) {
            return Err("Duplicate Rust archive member".into());
        }
        let header = item.header();
        let mode = header.mode().map_err(|_| corrupt)? & 0o7777;
        if header.entry_type().is_dir() && mode == 0o755 && directory(&path) {
            continue;
        }
        let executable = path.starts_with("bin/");
        let wanted_mode = if executable { 0o755 } else { 0o644 };
        let name = migration(&path);
        if !header.entry_type().is_file()
            || mode != wanted_mode
            || (path != "RELEASE-MANIFEST.json"
                && !PAYLOAD.contains(&path.as_str())
                && name.is_none())
        {
            return Err("Unexpected Rust archive member or type".into());
        }
        if path == "RELEASE-MANIFEST.json" {
            manifest =
                serde_json::from_reader(item).map_err(|_| "Invalid Rust payload manifest")?;
            continue;
        }
        let mut hasher = Sha256::new();
        if executable {
            let mut elf = [0u8; 64];
            item.read_exact(&mut elf)
                .map_err(|_| "Invalid Linux amd64 ELF")?;
            if elf[..6] != [0x7f, b'E', b'L', b'F', 2, 1] || elf[18..20] != [62, 0] {
                return Err("Invalid Linux amd64 ELF".into());
            }
            hasher.update(elf);
        }
        std::io::copy(&mut item, &mut hasher).map_err(|_| corrupt)?;
        let checksum = format!("{:x}", hasher.finalize());
        if let Some(name) = name {
            migrations.insert(name.to_owned(), checksum.clone());
        }
        hashes.insert(path, checksum);
    }

    if migrations.is_empty() || !PAYLOAD.iter().all(|name| hashes.contains_key(*name)) {
        return Err("Incomplete Rust archive".into());
    }
    if manifest["version"] != 1
        || manifest["artifact"] != "control-plane-release"
        || manifest["target"] != "x86_64-unknown-linux-gnu"
        || !manifest["protocolRevision"]
            .as_str()
            .is_some_and(|s| lower_hex(s, 40))
        || !manifest["cargoLockSha256"]
            .as_str()
            .is_some_and(|s| lower_hex(s, 64))
    {
        return Err("Invalid Rust payload manifest".into());
    }
    if serde_json::to_value(hashes).expect("serializable checksums") != manifest["files"] {
        return Err("Rust payload checksums do not match".into());
    }
    Ok(migrations)
}

/// Validate a gzip-compressed Rust release archive before extraction.
/// Returns migration names and SHA-256 checksums; no files are written.
pub fn validate_release_archive(archive: &[u8]) -> Result<BTreeMap<String, String>, String> {
    inspect(archive)
}

fn read(path: &Path) -> Result<Vec<u8>, String> {
    fs::read(path).map_err(|_| "Could not read release input".into())
}

fn record(path: &Path) -> Result<Value, String> {
    serde_json::from_slice(&read(path)?).map_err(|_| "Invalid release metadata".into())
}

fn migration_entries(manifest: &Value) -> Result<&Vec<Value>, String> {
    let entries = manifest["migrations"]
        .as_array()
        .filter(|v| !v.is_empty())
        .ok_or("Invalid release migrations")?;
    let mut seen = BTreeSet::new();
    for entry in entries {
        let name = entry["name"]
            .as_str()
            .filter(|v| valid_name(v))
            .ok_or("Invalid migration name")?;
        if !seen.insert(name) || !entry["checksum"].as_str().is_some_and(|v| lower_hex(v, 64)) {
            return Err("Invalid release migrations".into());
        }
    }
    Ok(entries)
}

fn pending_names(value: &Value) -> Result<Vec<&str>, String> {
    let mut seen = BTreeSet::new();
    value
        .as_array()
        .ok_or("Invalid pending migrations")?
        .iter()
        .map(|item| {
            let name = item
                .as_str()
                .filter(|v| valid_name(v))
                .ok_or("Invalid pending migration")?;
            if !seen.insert(name) {
                return Err("Duplicate pending migration".into());
            }
            Ok(name)
        })
        .collect()
}

fn preflight_metadata(manifest: &Value, preflight: &Value) -> Result<Value, String> {
    migration_entries(manifest)?;
    let fields = [
        "sourceReleaseId",
        "target",
        "workflowRunId",
        "workflowRunAttempt",
    ];
    if fields
        .iter()
        .any(|key| manifest.get(key).is_none() || manifest[*key] != preflight[*key])
        || manifest.pointer("/application/commit").is_none()
        || manifest["application"]["commit"] != preflight["application"]["commit"]
        || preflight["status"] != "preflight-succeeded"
        || serde_json::to_string(&manifest["migrations"]).ok()
            != serde_json::to_string(&preflight["migration"]["sourceMigrations"]).ok()
    {
        return Err("Preflight record does not match release".into());
    }
    pending_names(&preflight["migration"]["pendingMigrations"])?;
    let mut metadata = serde_json::Map::new();
    if let Some(value) = preflight["migration"].get("preMigrationStatus") {
        metadata.insert("preMigrationStatus".into(), value.clone());
    }
    metadata.insert(
        "pendingMigrations".into(),
        preflight["migration"]["pendingMigrations"].clone(),
    );
    if let Some(value) = preflight.get("stages") {
        metadata.insert("stages".into(), value.clone());
    }
    Ok(Value::Object(metadata))
}

pub fn verify_preflight(args: &[String], input: impl Read) -> Result<(), String> {
    let [manifest] = args else {
        return Err("Usage: verify-control-plane-preflight <manifest> < preflight-record".into());
    };
    let preflight: Value =
        serde_json::from_reader(input).map_err(|_| "Invalid preflight record")?;
    let metadata = preflight_metadata(&record(Path::new(manifest))?, &preflight)?;
    let status = match &metadata["preMigrationStatus"] {
        Value::Null => "not-checked",
        value => value.as_str().ok_or("Invalid preflight migration status")?,
    };
    if status.contains(['\r', '\n']) {
        return Err("Invalid preflight migration status".into());
    }
    let mut stages = Vec::new();
    if let Some(entries) = metadata["stages"].as_object() {
        for (stage, value) in entries {
            let result = value.as_str().ok_or("Invalid preflight stage result")?;
            if stage.contains([':', '\r', '\n']) || result.contains(['\r', '\n']) {
                return Err("Invalid preflight stage result".into());
            }
            stages.push(format!("{stage}:{result}"));
        }
    } else if !metadata["stages"].is_null() {
        return Err("Invalid preflight stage results".into());
    }
    println!("{status}\n{}", metadata["pendingMigrations"]);
    for stage in stages {
        println!("{stage}");
    }
    Ok(())
}

pub fn compact_record(input: impl Read) -> Result<(), String> {
    let record: Value = serde_json::from_reader(input).map_err(|_| "Invalid release record")?;
    if !record.is_object() {
        return Err("Invalid release record".into());
    }
    println!("{record}");
    Ok(())
}

pub fn verify_remote_deploy_input(args: &[String]) -> Result<(), String> {
    let [environment, directory] = args else {
        return Err("Expected environment and release directory".into());
    };
    let directory = Path::new(directory);
    let manifest = record(&directory.join("release-manifest.json"))?;
    let archive = read(&directory.join("application.tar.gz"))?;
    let unit = read(&directory.join("service.unit"))?;
    print!("{}", validate_remote_manifest(environment, &manifest, &archive, &unit)?);
    Ok(())
}

pub fn verify_remote_archive(args: &[String]) -> Result<(), String> {
    let [archive] = args else {
        return Err("Expected a Rust Control Plane archive".into());
    };
    validate_release_archive(&read(Path::new(archive))?)?;
    Ok(())
}

fn check_files(root: &Path, manifest: &Value) -> Result<(), String> {
    use std::os::unix::fs::MetadataExt;
    let entries = migration_entries(manifest)?;
    let payload = record(&root.join("RELEASE-MANIFEST.json"))?;
    let files = payload["files"]
        .as_object()
        .ok_or("Invalid payload files")?;
    for binary in ["bin/awop-control-plane", "bin/awop-db"] {
        let path = root.join(binary);
        let mode = fs::symlink_metadata(&path)
            .map_err(|_| "Invalid executable")?
            .mode();
        if mode & 0o177770 != 0o100750 {
            return Err("Invalid executable or mode".into());
        }
        let bytes = read(&path)?;
        if bytes.len() < 64
            || bytes[..6] != [0x7f, b'E', b'L', b'F', 2, 1]
            || bytes[18..20] != [62, 0]
            || files.get(binary).and_then(Value::as_str) != Some(hash(&bytes).as_str())
        {
            return Err("Invalid executable or checksum".into());
        }
    }
    for entry in entries {
        let path = format!(
            "prisma/migrations/{}/migration.sql",
            entry["name"].as_str().unwrap()
        );
        let checksum = entry["checksum"].as_str().unwrap();
        if files.get(&path).and_then(Value::as_str) != Some(checksum)
            || hash(&read(&root.join(&path))?) != checksum
        {
            return Err("Invalid migration checksum".into());
        }
    }
    Ok(())
}

pub fn verify_files(args: &[String], input: impl Read) -> Result<(), String> {
    let [root] = args else {
        return Err("Usage: verify-control-plane-files <release-root> < release-manifest".into());
    };
    let manifest = serde_json::from_reader(input).map_err(|_| "Invalid release manifest")?;
    check_files(Path::new(root), &manifest)
}

fn check_plan(manifest: &Value, pending: &Value, plan: &Value) -> Result<(), String> {
    let entries = migration_entries(manifest)?;
    let names = pending_names(pending)?;
    let expected: Vec<_> = entries
        .iter()
        .filter(|entry| names.contains(&entry["name"].as_str().unwrap()))
        .cloned()
        .collect();
    let ordered_names: Vec<_> = expected
        .iter()
        .map(|entry| entry["name"].as_str().unwrap())
        .collect();
    if plan["version"].as_f64() != Some(1.0)
        || names != ordered_names
        || serde_json::to_string(&plan["pending"]).ok() != serde_json::to_string(&expected).ok()
    {
        return Err("Migration plan does not match preflight".into());
    }
    Ok(())
}

pub fn verify_plan(args: &[String]) -> Result<(), String> {
    let [plan, manifest, pending] = args else {
        return Err(
            "Usage: verify-control-plane-plan <plan-file> <manifest> <pending-json>".into(),
        );
    };
    let pending: Value = serde_json::from_str(pending).map_err(|_| "Invalid pending migrations")?;
    check_plan(
        &record(Path::new(manifest))?,
        &pending,
        &record(Path::new(plan))?,
    )
}

#[cfg(test)]
mod remote_verification_tests {
    use super::*;
    use std::os::unix::fs::PermissionsExt;

    fn fixture() -> (tempfile::TempDir, Value, Value) {
        let dir = tempfile::tempdir().unwrap();
        fs::create_dir_all(dir.path().join("bin")).unwrap();
        fs::create_dir_all(dir.path().join("prisma/migrations/001")).unwrap();
        let mut elf = vec![0u8; 64];
        elf[..6].copy_from_slice(&[0x7f, b'E', b'L', b'F', 2, 1]);
        elf[18] = 62;
        let mut files = serde_json::Map::new();
        for name in ["bin/awop-control-plane", "bin/awop-db"] {
            let path = dir.path().join(name);
            fs::write(&path, &elf).unwrap();
            fs::set_permissions(path, fs::Permissions::from_mode(0o750)).unwrap();
            files.insert(name.into(), json!(hash(&elf)));
        }
        let sql = b"migration";
        let path = "prisma/migrations/001/migration.sql";
        fs::write(dir.path().join(path), sql).unwrap();
        files.insert(path.into(), json!(hash(sql)));
        fs::write(
            dir.path().join("RELEASE-MANIFEST.json"),
            json!({"files": files}).to_string(),
        )
        .unwrap();
        let migrations = json!([{"name":"001", "checksum":hash(sql)}, {"name":"002", "checksum":"b".repeat(64)}]);
        let manifest = json!({"sourceReleaseId":"source", "target":"control-plane", "application":{"commit":"commit"}, "workflowRunId":"12", "workflowRunAttempt":"1", "migrations":migrations});
        let preflight = json!({"sourceReleaseId":"source", "target":"control-plane", "application":{"commit":"commit"}, "workflowRunId":"12", "workflowRunAttempt":"1", "status":"preflight-succeeded", "migration":{"sourceMigrations":migrations, "pendingMigrations":["001", "002"], "preMigrationStatus":"empty"}, "stages":{}});
        (dir, manifest, preflight)
    }

    #[test]
    fn preflight_requires_same_attempt_and_ordered_migrations() {
        let (_, manifest, mut preflight) = fixture();
        assert_eq!(
            preflight_metadata(&manifest, &preflight).unwrap()["pendingMigrations"],
            json!(["001", "002"])
        );
        for (pointer, bad) in [
            ("/workflowRunAttempt", json!("2")),
            ("/status", json!("failed")),
            ("/migration/pendingMigrations", json!(["001", "001"])),
            ("/migration/pendingMigrations", json!(["../001"])),
            ("/migration/sourceMigrations", json!([])),
        ] {
            let original = preflight.pointer(pointer).unwrap().clone();
            *preflight.pointer_mut(pointer).unwrap() = bad;
            assert!(
                preflight_metadata(&manifest, &preflight).is_err(),
                "{pointer}"
            );
            *preflight.pointer_mut(pointer).unwrap() = original;
        }
        preflight["migration"]["sourceMigrations"]
            .as_array_mut()
            .unwrap()
            .reverse();
        assert!(preflight_metadata(&manifest, &preflight).is_err());
    }

    #[test]
    fn plan_requires_version_order_names_and_checksums() {
        let (_, manifest, _) = fixture();
        let pending = json!(["001", "002"]);
        let mut plan = json!({"version":1,"pending":manifest["migrations"]});
        assert!(check_plan(&manifest, &pending, &plan).is_ok());
        assert!(check_plan(&manifest, &json!(["002", "001"]), &plan).is_err());
        assert!(check_plan(&manifest, &json!(["001", "001"]), &plan).is_err());
        plan["version"] = json!(2);
        assert!(check_plan(&manifest, &pending, &plan).is_err());
        plan["version"] = json!(1);
        plan["pending"][0]["checksum"] = json!("bad");
        assert!(check_plan(&manifest, &pending, &plan).is_err());
        plan["pending"] = manifest["migrations"].clone();
        plan["pending"].as_array_mut().unwrap().reverse();
        assert!(check_plan(&manifest, &pending, &plan).is_err());
    }

    #[test]
    fn extracted_files_require_valid_elf_mode_and_hashes() {
        let (dir, mut manifest, _) = fixture();
        manifest["migrations"].as_array_mut().unwrap().pop();
        assert!(check_files(dir.path(), &manifest).is_ok());
        let binary = dir.path().join("bin/awop-db");
        let original = fs::read(&binary).unwrap();
        fs::set_permissions(&binary, fs::Permissions::from_mode(0o740)).unwrap();
        assert!(check_files(dir.path(), &manifest).is_err());
        fs::set_permissions(&binary, fs::Permissions::from_mode(0o750)).unwrap();
        let mut bad = original.clone();
        bad[18] = 3;
        fs::write(&binary, bad).unwrap();
        assert!(check_files(dir.path(), &manifest).is_err());
        fs::write(&binary, &original).unwrap();
        fs::write(
            dir.path().join("prisma/migrations/001/migration.sql"),
            b"changed",
        )
        .unwrap();
        assert!(check_files(dir.path(), &manifest).is_err());
    }
}

pub fn accept_staging_receipt(args: &[String], mut input: impl Read) -> Result<(), String> {
    let [release_id, manifest_path, output] = args else {
        return Err("Expected release ID, manifest and receipt path".into());
    };
    let mut bytes = Vec::new();
    input.read_to_end(&mut bytes).map_err(|_| "Could not read Staging release record")?;
    let text = String::from_utf8_lossy(&bytes);
    let mut markers = text.split('\n').filter_map(|line| line.strip_prefix("AWOP_ACCEPTED_RELEASE "));
    let marker = markers.next().ok_or("Expected one successful Staging release record")?;
    if markers.next().is_some() {
        return Err("Expected one successful Staging release record".into());
    }
    let receipt: Value = serde_json::from_str(marker).map_err(|_| "Invalid Staging release record")?;
    let manifest = record(Path::new(manifest_path))?;
    if receipt["environment"] != "staging" || receipt["runtime"] != "rust" || receipt["status"] != "succeeded"
        || receipt["releaseId"].as_str() != Some(release_id.as_str())
        || manifest["releaseId"].as_str() != Some(release_id.as_str())
        || ["artifactDigest", "workflowRunId", "workflowRunAttempt"].iter().any(|key| {
            manifest[*key].as_str().is_none() || receipt[*key] != manifest[*key]
        }) {
        return Err("Staging release record does not match this attempt".into());
    }
    let output = Path::new(output);
    let parent = output.parent().filter(|p| !p.as_os_str().is_empty()).unwrap_or(Path::new("."));
    let mut temporary = tempfile::NamedTempFile::new_in(parent).map_err(|_| "Could not write Staging release record")?;
    serde_json::to_writer_pretty(&mut temporary, &receipt).map_err(|_| "Could not write Staging release record")?;
    temporary.write_all(b"\n").map_err(|_| "Could not write Staging release record")?;
    temporary.persist(output).map_err(|_| "Could not write Staging release record")?;
    Ok(())
}

#[cfg(test)]
mod staging_receipt_tests {
    use super::*;

    #[test]
    fn staging_receipt_accepts_matching_record_and_preserves_it_on_refusal_and_retry() {
        let dir = tempfile::tempdir().unwrap();
        let manifest = dir.path().join("release-manifest.json");
        let output = dir.path().join("accepted-release.json");
        let expected = json!({"environment": "staging", "runtime": "rust", "status": "succeeded", "releaseId": "release-1", "artifactDigest": "digest", "workflowRunId": "123", "workflowRunAttempt": "2", "stages": {"release-success": "succeeded"}});
        fs::write(&manifest, serde_json::to_vec(&expected).unwrap()).unwrap();
        fs::write(&output, "previous receipt\n").unwrap();
        let args = vec!["release-1".into(), manifest.to_str().unwrap().into(), output.to_str().unwrap().into()];
        let marker = |value: &Value| format!("log line\nAWOP_ACCEPTED_RELEASE {value}\n");
        let mut refusals = vec!["no marker\n".to_string(), "AWOP_ACCEPTED_RELEASE {\n".into(), format!("{}{}", marker(&expected), marker(&expected))];
        for (field, wrong) in [("environment", "production"), ("runtime", "node"), ("status", "failed"), ("releaseId", "other"), ("artifactDigest", "other"), ("workflowRunId", "124"), ("workflowRunAttempt", "1")] {
            let mut invalid = expected.clone();
            invalid[field] = json!(wrong);
            refusals.push(marker(&invalid));
        }
        for initial in ["previous receipt\n", "accepted"] {
            if initial == "accepted" {
                accept_staging_receipt(&args, marker(&expected).as_bytes()).unwrap();
                assert_eq!(record(&output).unwrap(), expected);
            }
            let before = fs::read(&output).unwrap();
            for refusal in &refusals {
                assert!(accept_staging_receipt(&args, refusal.as_bytes()).is_err(), "{refusal}");
                assert_eq!(fs::read(&output).unwrap(), before);
            }
        }
        accept_staging_receipt(&args, marker(&expected).as_bytes()).unwrap();
        assert_eq!(record(&output).unwrap(), expected);
        let mut diagnostic = b"diagnostic: \xff\n".to_vec();
        diagnostic.extend_from_slice(marker(&expected).as_bytes());
        accept_staging_receipt(&args, diagnostic.as_slice()).unwrap();
        assert_eq!(record(&output).unwrap(), expected);
    }
}

pub fn validate_deploy(args: &[String]) -> Result<(), String> {
    let [environment, directory] = args else {
        return Err("Expected environment and release directory".into());
    };
    let directory = Path::new(directory);
    let manifest = record(&directory.join("release-manifest.json"))?;
    let archive = read(&directory.join("application.tar.gz"))?;
    let unit = read(&directory.join("service.unit"))?;
    let bootstrap = read(&directory.join("awop-node"))?;
    read(&directory.join("SHA256SUMS"))?;
    let fields = deploy_fields(environment, &manifest, &archive, &unit, &bootstrap)?;
    print!("{fields}");
    Ok(())
}

fn deploy_fields(environment: &str, manifest: &Value, archive: &[u8], unit: &[u8], bootstrap: &[u8]) -> Result<String, String> {
    let url = match environment {
        "staging" => "https://stg.awop.app",
        "production" => "https://awop.app",
        _ => return Err("Invalid deploy environment".into()),
    };
    let commit = manifest["application"]["commit"].as_str().filter(|s| lower_hex(s, 40))
        .ok_or("Invalid application commit")?;
    let digest = release_digest(archive, unit);
    let source_id = format!("control-plane-{}", &commit[..12]);
    let release_id = format!("{}-{}", source_id, &digest[..16]);
    if manifest["schemaVersion"].as_f64() != Some(3.0) || manifest["target"] != "control-plane"
        || manifest["runtime"] != "rust" || manifest["artifactDigest"] != digest
        || manifest["sourceReleaseId"] != source_id || manifest["releaseId"] != release_id
        || manifest["publicBaseUrl"] != url {
        return Err("Invalid Control Plane release manifest or artifact digest".into());
    }
    Ok(format!("control-plane\t{release_id}\t{source_id}\t{url}\trust\t{}", hash(bootstrap)))
}

/// Validate a Rust remote-deploy manifest against its archive and service unit.
/// Returns the eight newline-separated values consumed by remote-deploy, in order:
/// target, commit, migration compatibility, run ID, attempt, source ID, digest, runtime.
pub fn validate_remote_manifest(
    environment: &str,
    manifest: &Value,
    archive: &[u8],
    unit: &[u8],
) -> Result<String, String> {
    deploy_fields(environment, manifest, archive, unit, &[])?;
    let commit = manifest["application"]["commit"]
        .as_str()
        .ok_or("Invalid commit")?;
    let digest = manifest["artifactDigest"]
        .as_str()
        .ok_or("Invalid digest")?;
    let run = manifest["workflowRunId"]
        .as_str()
        .filter(|s| run_number(s))
        .ok_or("Invalid run ID")?;
    let attempt = manifest["workflowRunAttempt"]
        .as_str()
        .filter(|s| run_number(s))
        .ok_or("Invalid run attempt")?;
    if manifest["environment"] != environment
        || manifest["migrationCompatibility"] != "expand-compatible"
    {
        return Err("Invalid environment or migration compatibility".into());
    }
    if environment == "production" {
        if manifest["application"]["repository"] != REPOSITORY
            || manifest["application"]["branch"] != "main"
        {
            return Err("Invalid Production source".into());
        }
        if let Some(origin) = manifest.get("stagingRelease") {
            let origin_commit = match origin.get("commit") {
                None | Some(Value::Null) => commit,
                Some(value) => value
                    .as_str()
                    .filter(|s| lower_hex(s, 40))
                    .ok_or("Invalid Staging commit")?,
            };
            if manifest.get("builtFromCommit").is_some()
                || origin["releaseId"]
                    != format!("control-plane-{}-{}", &origin_commit[..12], &digest[..16])
                || !["workflowRunId", "workflowRunAttempt"]
                    .iter()
                    .all(|key| origin[*key].as_str().is_some_and(run_number))
            {
                return Err("Invalid Staging provenance".into());
            }
        } else if manifest["builtFromCommit"] != commit {
            return Err("Missing Rust Production build provenance".into());
        }
    }
    Ok(format!(
        "control-plane\n{commit}\nexpand-compatible\n{run}\n{attempt}\n{}\n{digest}\nrust\n",
        manifest["sourceReleaseId"]
            .as_str()
            .ok_or("Invalid source ID")?
    ))
}

#[cfg(test)]
mod deploy_tests {
    use super::*;

    #[test]
    fn validates_both_deploy_environments_before_emitting_fields() {
        let (archive, unit, bootstrap) = (b"archive".as_slice(), b"unit".as_slice(), b"node".as_slice());
        let commit = "a".repeat(40);
        let digest = release_digest(archive, unit);
        let source = format!("control-plane-{}", &commit[..12]);
        let id = format!("{source}-{}", &digest[..16]);
        for (environment, url) in [("staging", "https://stg.awop.app"), ("production", "https://awop.app")] {
            let manifest = json!({"schemaVersion": 3, "target": "control-plane", "runtime": "rust", "application": {"commit": commit}, "artifactDigest": digest, "sourceReleaseId": source, "releaseId": id, "publicBaseUrl": url});
            assert_eq!(deploy_fields(environment, &manifest, archive, unit, bootstrap).unwrap(), format!("control-plane\t{id}\t{source}\t{url}\trust\t{}", hash(bootstrap)));
            for spelling in ["3.0", "3e0"] {
                let mut equivalent = manifest.clone();
                equivalent["schemaVersion"] = serde_json::from_str(spelling).unwrap();
                assert_eq!(deploy_fields(environment, &equivalent, archive, unit, bootstrap).unwrap(), deploy_fields(environment, &manifest, archive, unit, bootstrap).unwrap(), "{spelling}");
            }
            for (pointer, value) in [("/schemaVersion", json!(2)), ("/schemaVersion", json!("3")), ("/schemaVersion", json!(null)), ("/schemaVersion", json!(true)), ("/schemaVersion", json!([])), ("/schemaVersion", json!({})), ("/target", json!("web")), ("/runtime", json!("node")), ("/application/commit", json!("A".repeat(40))), ("/artifactDigest", json!("bad")), ("/sourceReleaseId", json!("bad")), ("/releaseId", json!("bad")), ("/publicBaseUrl", json!("https://wrong.example"))] {
                let mut invalid = manifest.clone();
                *invalid.pointer_mut(pointer).unwrap() = value;
                assert!(deploy_fields(environment, &invalid, archive, unit, bootstrap).is_err(), "{pointer}");
            }
            assert!(deploy_fields(environment, &manifest, b"changed", unit, bootstrap).is_err());
            assert!(deploy_fields(environment, &manifest, archive, b"changed", bootstrap).is_err());
        }
    }
}

#[cfg(test)]
mod remote_validation_tests {
    use super::*;
    use flate2::{Compression, write::GzEncoder};

    fn archive(extra: Option<(&str, &[u8])>) -> Vec<u8> {
        let mut elf = vec![0u8; 64];
        elf[..6].copy_from_slice(&[0x7f, b'E', b'L', b'F', 2, 1]);
        elf[18] = 62;
        let files: Vec<(&str, &[u8])> = vec![
            ("README.md", b"readme"),
            ("operations.json", b"{}"),
            ("bin/awop-control-plane", &elf),
            ("bin/awop-db", &elf),
            ("prisma/migrations/migration_lock.toml", b"lock"),
            ("prisma/migrations/001_initial/migration.sql", b"SELECT 1;"),
        ];
        let hashes: BTreeMap<_, _> = files
            .iter()
            .map(|(name, bytes)| (*name, hash(bytes)))
            .collect();
        let manifest = serde_json::to_vec(&json!({"version":1,"artifact":"control-plane-release", "target":"x86_64-unknown-linux-gnu", "protocolRevision":"a".repeat(40), "cargoLockSha256":"b".repeat(64), "files":hashes})).unwrap();
        let mut builder = tar::Builder::new(GzEncoder::new(Vec::new(), Compression::default()));
        for (name, bytes) in files
            .into_iter()
            .chain(std::iter::once((
                "RELEASE-MANIFEST.json",
                manifest.as_slice(),
            )))
            .chain(extra)
        {
            let mut header = tar::Header::new_ustar();
            header.set_size(bytes.len() as u64);
            header.set_mode(if name.starts_with("bin/") {
                0o755
            } else {
                0o644
            });
            let path = format!("./{name}");
            header.as_mut_bytes()[..path.len()].copy_from_slice(path.as_bytes());
            header.set_cksum();
            builder.append(&header, bytes).unwrap();
        }
        builder.into_inner().unwrap().finish().unwrap()
    }

    #[test]
    fn validates_complete_archives_and_rejects_unsupported_members_and_formats() {
        let valid = archive(None);
        assert_eq!(
            validate_release_archive(&valid).unwrap().get("001_initial"),
            Some(&hash(b"SELECT 1;"))
        );
        assert!(validate_release_archive(&archive(Some(("unexpected", b"x")))).is_err());
        assert!(validate_release_archive(b"not a gzip archive").is_err());
        assert!(validate_release_archive(&valid[..valid.len() / 2]).is_err());
    }

    #[test]
    fn validates_remote_identity_and_production_origins() {
        let archive = archive(None);
        let unit = b"service";
        let commit = "a".repeat(40);
        let digest = release_digest(&archive, unit);
        let source = format!("control-plane-{}", &commit[..12]);
        let id = format!("{source}-{}", &digest[..16]);
        let mut manifest = json!({"schemaVersion":3,"environment":"staging","target":"control-plane","runtime":"rust", "application":{"repository":REPOSITORY,"branch":"develop","commit":commit}, "artifactDigest":digest,"sourceReleaseId":source,"releaseId":id,"publicBaseUrl":"https://stg.awop.app","migrationCompatibility":"expand-compatible","workflowRunId":"42","workflowRunAttempt":"1"});
        assert_eq!(
            validate_remote_manifest("staging", &manifest, &archive, unit).unwrap(),
            format!(
                "control-plane\n{commit}\nexpand-compatible\n42\n1\n{source}\n{digest}\nrust\n"
            )
        );
        for (field, bad) in [
            ("environment", json!("production")),
            ("target", json!("web")),
            ("migrationCompatibility", json!("unsafe")),
            ("workflowRunId", json!("01")),
            ("workflowRunAttempt", json!(0)),
            ("releaseId", json!("bad")),
            ("artifactDigest", json!("bad")),
        ] {
            let mut invalid = manifest.clone();
            invalid[field] = bad;
            assert!(
                validate_remote_manifest("staging", &invalid, &archive, unit).is_err(),
                "{field}"
            );
        }
        assert!(validate_remote_manifest("staging", &manifest, &archive, b"other").is_err());
        assert!(validate_remote_manifest("production", &manifest, &archive, unit).is_err());
        manifest["environment"] = json!("production");
        manifest["publicBaseUrl"] = json!("https://awop.app");
        manifest["application"]["branch"] = json!("main");
        manifest["builtFromCommit"] = json!(commit);
        assert!(validate_remote_manifest("production", &manifest, &archive, unit).is_ok());
        manifest.as_object_mut().unwrap().remove("builtFromCommit");
        assert!(validate_remote_manifest("production", &manifest, &archive, unit).is_err());
        manifest["stagingRelease"] =
            json!({"releaseId":id,"workflowRunId":"7","workflowRunAttempt":"2"});
        assert!(validate_remote_manifest("production", &manifest, &archive, unit).is_ok());
        let old_commit = "b".repeat(40);
        manifest["stagingRelease"]["commit"] = json!(old_commit);
        manifest["stagingRelease"]["releaseId"] = json!(format!(
            "control-plane-{}-{}",
            &old_commit[..12],
            &digest[..16]
        ));
        assert!(validate_remote_manifest("production", &manifest, &archive, unit).is_ok());
        manifest["stagingRelease"]["workflowRunAttempt"] = json!("0");
        assert!(validate_remote_manifest("production", &manifest, &archive, unit).is_err());
    }
}

fn source_tree(source: &Path, commit: &str) -> Result<String, String> {
    let output = std::process::Command::new("git")
        .arg("-C")
        .arg(source)
        .args(["rev-parse", "--verify", &format!("{commit}^{{tree}}")])
        .output()
        .map_err(|_| "Cannot check Git tree for promotion")?;
    let tree = std::str::from_utf8(&output.stdout)
        .map_err(|_| "Invalid Git tree")?
        .trim();
    if !output.status.success() || !lower_hex(tree, 40) {
        return Err("Staging source tree is unavailable".into());
    }
    Ok(tree.to_owned())
}

fn accepted(
    dir: &Path,
    archive: &[u8],
    unit: &[u8],
    commit: &str,
    digest: &str,
    source: &Path,
) -> Result<Value, String> {
    let staged = record(&dir.join("release-manifest.json"))?;
    let receipt = record(&dir.join("accepted-release.json"))?;
    let staged_commit = staged["application"]["commit"]
        .as_str()
        .filter(|id| lower_hex(id, 40))
        .ok_or("Invalid Staging commit")?;
    if staged_commit != commit
        && source_tree(source, staged_commit)? != source_tree(source, commit)?
    {
        return Err("Staging and Production source trees differ".into());
    }
    let id = format!("control-plane-{}-{}", &staged_commit[..12], &digest[..16]);
    let ids = ["workflowRunId", "workflowRunAttempt"];
    let stages = [
        "migration-recheck",
        "local-health",
        "public-health",
        "release-success",
    ];
    if staged["schemaVersion"] != 3
        || receipt["schemaVersion"] != 1
        || [&staged, &receipt].iter().any(|v| {
            v["environment"] != "staging"
                || v["target"] != "control-plane"
                || v["runtime"] != "rust"
                || v["releaseId"] != id
                || v["artifactDigest"] != digest
                || v["application"]["repository"] != REPOSITORY
                || v["application"]["commit"] != staged_commit
        })
        || staged["migrationCompatibility"] != "expand-compatible"
        || receipt["status"] != "succeeded"
        || receipt["currentStage"] != "release-success"
        || receipt["migration"]["postMigrationStatus"] != "up-to-date"
        || !stages.iter().all(|s| receipt["stages"][s] == "succeeded")
        || !ids
            .iter()
            .all(|s| staged[s].as_str().is_some_and(run_number) && staged[s] == receipt[s])
        || read(&dir.join("application.tar.gz"))? != archive
        || read(&dir.join("service.unit"))? != unit
    {
        return Err("Staging acceptance does not match the Production artifact".into());
    }
    let mut origin = json!({"releaseId": id, "workflowRunId": staged["workflowRunId"], "workflowRunAttempt": staged["workflowRunAttempt"]});
    if staged_commit != commit {
        origin["commit"] = json!(staged_commit);
    }
    Ok(origin)
}

pub fn run(args: &[String]) -> Result<(), String> {
    let [
        environment,
        archive_path,
        output,
        bootstrap,
        source,
        commit,
        run_id,
        attempt,
        rest @ ..,
    ] = args
    else {
        return Err("Usage: control-plane-rust-release <staging|production> <archive> <new-output> <bootstrap-node> <source> <commit> <run> <attempt> [accepted-staging-directory]".into());
    };
    let (branch, origin) = match (environment.as_str(), rest.len()) {
        ("staging", 0) => ("develop", "https://stg.awop.app"),
        ("production", 0 | 1) => ("main", "https://awop.app"),
        _ => return Err("Invalid release environment or Staging promotion arguments".into()),
    };
    if !lower_hex(commit, 40) || !run_number(run_id) || !run_number(attempt) {
        return Err("Invalid deployment identity".into());
    }
    let archive = read(Path::new(archive_path))?;
    let migrations = inspect(&archive)?;
    let dir = Path::new(source).join("prisma/migrations");
    let bad_source = "Source migrations do not match the Rust archive";
    let mut source_names = BTreeSet::new();
    for entry in fs::read_dir(&dir).map_err(|_| bad_source)? {
        let entry = entry.map_err(|_| bad_source)?;
        if entry.file_type().map_err(|_| bad_source)?.is_dir() {
            source_names.insert(entry.file_name().into_string().map_err(|_| bad_source)?);
        }
    }
    if !source_names.iter().eq(migrations.keys()) {
        return Err(bad_source.into());
    }
    let mut migration_list = Vec::new();
    for (name, checksum) in migrations {
        if hash(&read(&dir.join(&name).join("migration.sql"))?) != checksum {
            return Err(bad_source.into());
        }
        migration_list.push(json!({"name": name, "checksum": checksum}));
    }
    let unit = read(
        &Path::new("deployment")
            .join(environment)
            .join("systemd/awop-control-plane.service"),
    )?;
    let digest = release_digest(&archive, &unit);
    let source_id = format!("control-plane-{}", &commit[..12]);
    let id = format!("{}-{}", source_id, &digest[..16]);
    let mut manifest = json!({"schemaVersion":3,"environment":environment,"target":"control-plane","runtime":"rust",
        "sourceReleaseId":source_id,"artifactDigest":digest,"releaseId":id,"publicBaseUrl":origin,
        "application":{"repository":REPOSITORY,"branch":branch,"commit":commit},"migrationCompatibility":"expand-compatible",
        "migrations":migration_list,"workflowRunId":run_id,"workflowRunAttempt":attempt});
    if let [staged] = rest {
        manifest["stagingRelease"] = accepted(
            Path::new(staged),
            &archive,
            &unit,
            commit,
            &digest,
            Path::new(source),
        )?;
    } else if environment == "production" {
        let head = std::process::Command::new("git")
            .arg("-C")
            .arg(source)
            .args(["rev-parse", "--verify", "HEAD"])
            .output()
            .map_err(|_| "Cannot verify the Production source commit")?;
        if !head.status.success() || String::from_utf8_lossy(&head.stdout).trim() != commit {
            return Err("Production checkout does not match the requested commit".into());
        }
        manifest["builtFromCommit"] = json!(commit);
    }
    let mut manifest = serde_json::to_vec_pretty(&manifest).expect("serializable manifest");
    manifest.push(b'\n');
    let files = [
        ("application.tar.gz", archive.as_slice()),
        ("service.unit", &unit),
        ("release-manifest.json", &manifest),
    ];
    let sums: String = files
        .iter()
        .map(|(name, b)| format!("{}  {name}\n", hash(b)))
        .collect();

    let output = Path::new(output);
    // Validate and stage every file before reserving the new output directory.
    let parent = output
        .parent()
        .filter(|p| !p.as_os_str().is_empty())
        .unwrap_or(Path::new("."));
    let stage = tempfile::tempdir_in(parent).map_err(|_| "Could not stage release")?;
    for (name, bytes) in files {
        fs::write(stage.path().join(name), bytes).map_err(|_| "Could not stage release")?;
    }
    fs::write(stage.path().join("SHA256SUMS"), sums).map_err(|_| "Could not stage release")?;
    fs::copy(bootstrap, stage.path().join("awop-node"))
        .map_err(|_| "Could not stage release bootstrap")?;
    fs::create_dir(output).map_err(|_| "Release output must be a new directory")?;
    fs::rename(stage.path(), output).map_err(|_| {
        let _ = fs::remove_dir(output);
        "Could not publish release"
    })?;
    Ok(())
}
