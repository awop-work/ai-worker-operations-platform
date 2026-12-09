use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::{fs, io::Write, os::unix::fs::OpenOptionsExt, path::Path};

fn migration_checksums(source: &Path) -> Result<Vec<Value>, String> {
    let root = source.join("prisma");
    let migrations = root.join("migrations");
    for path in [&root, &migrations] {
        if !fs::symlink_metadata(path).is_ok_and(|metadata| metadata.is_dir()) {
            return Err("Control Plane Migration tree is missing or invalid.".into());
        }
    }
    let mut directories = Vec::new();
    for entry in fs::read_dir(migrations).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let kind = entry.file_type().map_err(|e| e.to_string())?;
        if kind.is_symlink() {
            return Err("Control Plane Migration tree cannot contain symbolic links.".into());
        }
        if kind.is_dir() {
            let name = entry
                .file_name()
                .into_string()
                .map_err(|_| "Invalid migration name")?;
            directories.push((name, entry.path()));
        }
    }
    directories.sort_by(|a, b| a.0.cmp(&b.0));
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
        let sql = path.join("migration.sql");
        if !fs::symlink_metadata(&sql).is_ok_and(|metadata| metadata.is_file()) {
            return Err(format!(
                "Migration {name} must contain a regular migration.sql file."
            ));
        }
        let bytes = fs::read(sql).map_err(|e| e.to_string())?;
        result.push(json!({"name": name, "checksum": format!("{:x}", Sha256::digest(bytes))}));
    }
    Ok(result)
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
    let migrations = migration_checksums(Path::new(source))?;
    let manifest = json!({
        "schemaVersion": 2,
        "environment": environment,
        "target": "control-plane",
        "sourceReleaseId": format!("control-plane-{}", &commit[..12]),
        "publicBaseUrl": url,
        "application": {"repository": repository, "branch": branch, "commit": commit},
        "workflowRunId": run_id,
        "workflowRunAttempt": attempt,
        "migrationCompatibility": compatibility,
        "migrations": migrations,
    });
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
    use super::classify_plan;
    use serde_json::json;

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
