use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::{
    fs,
    io::Write,
    os::unix::fs::OpenOptionsExt,
    path::{Path, PathBuf},
};

fn utf16_cmp(a: &str, b: &str) -> std::cmp::Ordering {
    a.encode_utf16().cmp(b.encode_utf16())
}

fn schema_files(root: &Path, dir: &Path, files: &mut Vec<(String, PathBuf)>) -> Result<(), String> {
    for entry in fs::read_dir(dir).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let path = entry.path();
        let relative = path
            .strip_prefix(root)
            .map_err(|e| e.to_string())?
            .to_str()
            .ok_or("Invalid schema filename")?
            .to_owned();
        if relative == "migrations" || relative.starts_with("migrations/") {
            continue;
        }
        let metadata = fs::symlink_metadata(&path).map_err(|e| e.to_string())?;
        if metadata.file_type().is_symlink() {
            return Err("Control Plane Prisma schema tree cannot contain symbolic links.".into());
        }
        if metadata.is_dir() {
            schema_files(root, &path, files)?;
        } else if relative.ends_with(".prisma") {
            if !metadata.is_file() {
                return Err("Control Plane Prisma schema file is invalid.".into());
            }
            files.push((relative, path));
        }
    }
    Ok(())
}

fn checksums(source: &Path) -> Result<(String, Vec<serde_json::Value>), String> {
    let root = source.join("prisma");
    let migrations = root.join("migrations");
    if !root.join("schema.prisma").exists() || !migrations.exists() {
        return Err("Control Plane schema or Migration tree is missing.".into());
    }
    let root_metadata = fs::symlink_metadata(&root).map_err(|e| e.to_string())?;
    if !root_metadata.is_dir() || root_metadata.file_type().is_symlink() {
        return Err("Control Plane Prisma schema directory is invalid.".into());
    }
    let mut files = Vec::new();
    schema_files(&root, &root, &mut files)?;
    files.sort_by(|a, b| utf16_cmp(&a.0, &b.0));
    if !files.iter().any(|(name, _)| name == "schema.prisma") {
        return Err("Control Plane root Prisma schema is missing.".into());
    }
    let mut hash = Sha256::new();
    for (name, path) in files {
        let bytes = fs::read(path).map_err(|e| e.to_string())?;
        hash.update(name.as_bytes());
        hash.update(b"\0");
        hash.update(bytes.len().to_string().as_bytes());
        hash.update(b"\0");
        hash.update(&bytes);
        hash.update(b"\0");
    }
    let mut directories = Vec::new();
    for entry in fs::read_dir(migrations).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        if fs::metadata(entry.path())
            .map_err(|e| e.to_string())?
            .is_dir()
        {
            let name = entry
                .file_name()
                .into_string()
                .map_err(|_| "Invalid migration name")?;
            directories.push((name, entry.path()));
        }
    }
    directories.sort_by(|a, b| utf16_cmp(&a.0, &b.0));
    if directories.is_empty() {
        return Err("Control Plane Migration tree is empty.".into());
    }
    let mut result = Vec::new();
    for (name, path) in directories {
        if name.is_empty()
            || !name
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
        {
            return Err("Control Plane Migration tree is invalid.".into());
        }
        let bytes = fs::read(path.join("migration.sql")).map_err(|e| e.to_string())?;
        result.push(json!({"name": name, "checksum": format!("{:x}", Sha256::digest(bytes))}));
    }
    Ok((format!("{:x}", hash.finalize()), result))
}

fn classify_plan(manifest: &Value, plan: &Value) -> Result<Value, String> {
    let migrations = manifest["migrations"]
        .as_array()
        .ok_or("Invalid Migration list")?;
    let pending = plan["pending"].as_array().ok_or("Invalid plan")?;
    if plan["version"] != 1 || pending.len() > migrations.len() {
        return Err("Invalid plan".into());
    }
    let expected = &migrations[migrations.len() - pending.len()..];
    let mut names = Vec::with_capacity(pending.len());
    for (item, source) in pending.iter().zip(expected) {
        let name = item
            .get("name")
            .and_then(Value::as_str)
            .ok_or("Invalid plan")?;
        let checksum = item
            .get("checksum")
            .and_then(Value::as_str)
            .ok_or("Invalid plan")?;
        if source.get("name").and_then(Value::as_str) != Some(name)
            || source.get("checksum").and_then(Value::as_str) != Some(checksum)
        {
            return Err("Plan mismatch".into());
        }
        names.push(name);
    }
    let status = if pending.len() == migrations.len() {
        "empty"
    } else if pending.is_empty() {
        "up-to-date"
    } else {
        "pending-forward-migrations"
    };
    Ok(json!({"status": status, "pending": names}))
}

pub fn plan(args: &[String]) -> Result<(), String> {
    let [manifest_path, plan_json] = args else {
        return Err("Invalid preflight plan arguments".into());
    };
    let manifest: Value =
        serde_json::from_slice(&fs::read(manifest_path).map_err(|e| e.to_string())?)
            .map_err(|_| "Invalid preflight manifest")?;
    let plan: Value = serde_json::from_str(plan_json).map_err(|_| "Invalid plan")?;
    let classified = classify_plan(&manifest, &plan)?;
    let status = classified["status"]
        .as_str()
        .ok_or("Invalid migration status")?;
    println!("{}\t{}", status, classified["pending"]);
    Ok(())
}

pub fn record(args: &[String]) -> Result<(), String> {
    let [manifest_path] = args else {
        return Err("Invalid preflight record arguments".into());
    };
    let manifest: Value =
        serde_json::from_slice(&fs::read(manifest_path).map_err(|e| e.to_string())?)
            .map_err(|_| "Invalid preflight manifest")?;
    let value = |key: &str| std::env::var(key).map_err(|_| format!("Missing {key}"));
    let previous = value("PREVIOUS_RELEASE_ID")?;
    let previous = if previous.is_empty() {
        Value::Null
    } else {
        json!(previous)
    };
    let pending: Value = serde_json::from_str(&value("PENDING_MIGRATIONS_JSON")?)
        .map_err(|_| "Invalid pending migrations")?;
    let applied: Value = serde_json::from_str(&value("APPLIED_MIGRATIONS_JSON")?)
        .map_err(|_| "Invalid applied migrations")?;
    let stages: serde_json::Map<String, Value> = value("STAGE_RESULTS")?
        .lines()
        .map(|entry| {
            entry
                .split_once(':')
                .map(|(k, v)| (k.to_owned(), json!(v)))
                .ok_or_else(|| "Invalid preflight stage".to_owned())
        })
        .collect::<Result<_, _>>()?;
    let record = json!({
        "schemaVersion": 1, "environment": manifest["environment"],
        "status": value("DEPLOYMENT_STATUS")?, "currentStage": value("CURRENT_STAGE")?,
        "sourceReleaseId": manifest["sourceReleaseId"], "target": manifest["target"],
        "application": manifest["application"], "workflowRunId": manifest["workflowRunId"],
        "workflowRunAttempt": manifest["workflowRunAttempt"], "previousReleaseId": previous,
        "build": {"status": "not-started", "workflowRunId": manifest["workflowRunId"]},
        "migration": {
            "compatibility": {"declaration": value("MIGRATION_COMPATIBILITY")?, "verification": {"status":"unverified", "evidence":[]}},
            "preMigrationStatus": value("PRE_MIGRATION_STATUS")?, "postMigrationStatus": value("POST_MIGRATION_STATUS")?,
            "pendingMigrations": pending, "sourceMigrations": manifest["migrations"], "appliedMigrations": applied,
            "previousReleaseId": previous, "priorAndTargetReleaseCompatible": null,
            "newSchemaDependencySwitch": "when a pending forward Migration is applied, before the target application is switched",
            "oldSchemaRemovalCondition": "after the old application and runners no longer write to the target schema and reads and writes have switched"
        },
        "stages": stages,
        "recordedAt": chrono::DateTime::<chrono::Utc>::from(std::time::SystemTime::now()).to_rfc3339_opts(chrono::SecondsFormat::Millis, true)
    });
    println!(
        "{}",
        serde_json::to_string_pretty(&record).map_err(|e| e.to_string())?
    );
    Ok(())
}

pub fn run(args: &[String]) -> Result<(), String> {
    let [
        environment,
        source,
        commit,
        repository,
        branch,
        compatibility,
        url,
        run_id,
        attempt,
        output,
        bootstrap,
    ] = args
    else {
        return Err("Invalid preflight arguments".into());
    };
    if commit.len() != 40
        || !commit
            .bytes()
            .all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b))
        || repository != "awop-work/awop-control-plane"
        || compatibility != "expand-compatible"
        || !matches!(
            (environment.as_str(), branch.as_str(), url.as_str()),
            ("staging", "develop", "https://stg.awop.app")
                | ("production", "main", "https://awop.app")
        )
        || [run_id, attempt]
            .iter()
            .any(|s| s.starts_with('0') || s.is_empty() || !s.bytes().all(|b| b.is_ascii_digit()))
    {
        return Err("Invalid preflight release identity".into());
    }
    let bootstrap = Path::new(bootstrap);
    if !fs::symlink_metadata(bootstrap)
        .map_err(|e| e.to_string())?
        .is_file()
    {
        return Err("Control Plane preflight bootstrap must be a regular file.".into());
    }
    let mut bootstrap_file = fs::File::open(bootstrap).map_err(|e| e.to_string())?;
    let mut bootstrap_hash = Sha256::new();
    std::io::copy(&mut bootstrap_file, &mut bootstrap_hash).map_err(|e| e.to_string())?;
    let (schema_checksum, migrations) = checksums(Path::new(source))?;
    let manifest = json!({"schemaVersion": 2, "environment": environment, "target": "control-plane", "sourceReleaseId": format!("control-plane-{}", &commit[..12]), "publicBaseUrl": url, "application": {"repository": repository, "branch": branch, "commit": commit}, "workflowRunId": run_id, "workflowRunAttempt": attempt, "migrationCompatibility": compatibility, "schemaChecksum": schema_checksum, "migrations": migrations});
    let mut file = fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .mode(0o600)
        .open(output)
        .map_err(|e| e.to_string())?;
    let bytes = format!(
        "{}\n",
        serde_json::to_string_pretty(&manifest).map_err(|e| e.to_string())?
    );
    file.write_all(bytes.as_bytes())
        .map_err(|e| e.to_string())?;
    println!(
        "{:x} {} {} {} {:x}",
        Sha256::digest(bytes.as_bytes()),
        commit,
        run_id,
        attempt,
        bootstrap_hash.finalize(),
    );
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::{classify_plan, utf16_cmp};
    use serde_json::json;

    #[test]
    fn preflight_sorts_supplementary_names_like_javascript() {
        let mut names = ["models/\u{e000}.prisma", "models/\u{10000}.prisma"];
        names.sort_by(|a, b| utf16_cmp(a, b));
        assert_eq!(names, ["models/\u{10000}.prisma", "models/\u{e000}.prisma"]);
    }

    #[test]
    fn preflight_classifies_only_matching_migration_suffixes() {
        let first = json!({"name": "001", "checksum": "a"});
        let second = json!({"name": "002", "checksum": "b"});
        let manifest = json!({"migrations": [first.clone(), second.clone()]});
        for (pending, expected) in [
            (
                json!([first.clone(), second.clone()]),
                json!({"status":"empty", "pending":["001", "002"]}),
            ),
            (
                json!([second]),
                json!({"status":"pending-forward-migrations", "pending":["002"]}),
            ),
            (json!([]), json!({"status":"up-to-date", "pending":[]})),
        ] {
            assert_eq!(
                classify_plan(&manifest, &json!({"version": 1, "pending": pending})).unwrap(),
                expected
            );
        }
        assert!(classify_plan(&manifest, &json!({"version": 1, "pending": [first]})).is_err());
        assert!(classify_plan(&manifest, &json!({"version": 2, "pending": []})).is_err());
        assert!(
            classify_plan(
                &manifest,
                &json!({"version": 1, "pending": [{"name":"002", "checksum":"bad"}]})
            )
            .is_err()
        );
    }
}
