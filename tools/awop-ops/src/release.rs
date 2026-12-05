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

fn read(path: &Path) -> Result<Vec<u8>, String> {
    fs::read(path).map_err(|_| "Could not read release input".into())
}

fn record(path: &Path) -> Result<Value, String> {
    serde_json::from_slice(&read(path)?).map_err(|_| "Invalid release metadata".into())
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
