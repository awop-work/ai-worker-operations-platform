use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::{
    fs,
    os::unix::fs::{PermissionsExt, symlink},
    path::Path,
    process::Command,
};

fn preflight(
    source: &Path,
    output: &Path,
    environment: &str,
    bootstrap: &Path,
) -> std::process::Output {
    let (branch, url) = match environment {
        "staging" => ("develop", "https://stg.awop.app"),
        "production" => ("main", "https://awop.app"),
        _ => unreachable!(),
    };
    Command::new(env!("CARGO_BIN_EXE_awop-ops"))
        .args(["control-plane-preflight", environment])
        .arg(source)
        .args([
            &"a".repeat(40),
            "awop-work/awop-control-plane",
            branch,
            "expand-compatible",
            url,
            "1",
            "1",
        ])
        .arg(output)
        .arg(bootstrap)
        .output()
        .unwrap()
}

fn expected_migrations(source: &Path) -> Vec<Value> {
    let mut entries: Vec<_> = fs::read_dir(source.join("prisma/migrations"))
        .unwrap()
        .map(|entry| entry.unwrap())
        .filter(|entry| entry.file_type().unwrap().is_dir())
        .collect();
    entries.sort_by_key(|entry| entry.file_name());
    entries.iter().map(|entry| json!({
        "name": entry.file_name().to_str().unwrap(),
        "checksum": format!("{:x}", Sha256::digest(fs::read(entry.path().join("migration.sql")).unwrap())),
    })).collect()
}

#[test]
fn sql_migrations_are_ordered_and_checksummed_without_models() {
    let temp = tempfile::tempdir().unwrap();
    let source = temp.path().join("source");
    for (name, sql) in [
        (
            "20260928000000_forward",
            "ALTER TABLE fixture ADD label text;\n",
        ),
        (
            "20260927000000_initial",
            "CREATE TABLE fixture (id text);\n",
        ),
    ] {
        let directory = source.join("prisma/migrations").join(name);
        fs::create_dir_all(&directory).unwrap();
        fs::write(directory.join("migration.sql"), sql).unwrap();
    }
    let bootstrap = temp.path().join("bootstrap");
    fs::write(&bootstrap, "fixture bootstrap").unwrap();
    for environment in ["staging", "production"] {
        let output = temp.path().join(environment);
        let result = preflight(&source, &output, environment, &bootstrap);
        assert!(
            result.status.success(),
            "{}",
            String::from_utf8_lossy(&result.stderr)
        );
        let manifest: Value = serde_json::from_slice(&fs::read(&output).unwrap()).unwrap();
        assert_eq!(manifest["migrations"], json!(expected_migrations(&source)));
        assert!(manifest.get("schemaChecksum").is_none());
        assert_eq!(
            fs::metadata(output).unwrap().permissions().mode() & 0o777,
            0o600
        );
    }
    let real_source = std::env::var_os("AWOP_TEST_CONTROL_PLANE_SOURCE")
        .map(std::path::PathBuf::from)
        .unwrap_or(source);
    let expected = expected_migrations(&real_source);
    assert!(!expected.is_empty());
    let output = temp.path().join("source-preflight.json");
    let result = preflight(&real_source, &output, "staging", &bootstrap);
    assert!(
        result.status.success(),
        "{}",
        String::from_utf8_lossy(&result.stderr)
    );
    let manifest: Value = serde_json::from_slice(&fs::read(output).unwrap()).unwrap();
    assert_eq!(manifest["migrations"], json!(expected));
}

#[test]
fn invalid_migration_paths_are_rejected_before_manifest_creation() {
    let temp = tempfile::tempdir().unwrap();
    let source = temp.path().join("source");
    let root = source.join("prisma");
    let migrations = root.join("migrations");
    let sql = migrations.join("20260927000000_initial/migration.sql");
    fs::create_dir_all(sql.parent().unwrap()).unwrap();
    fs::write(&sql, "CREATE TABLE fixture (id text);\n").unwrap();
    let bootstrap = temp.path().join("bootstrap");
    fs::write(&bootstrap, "fixture bootstrap").unwrap();
    for environment in ["staging", "production"] {
        let output = temp.path().join(environment);
        let check = || {
            assert!(
                !preflight(&source, &output, environment, &bootstrap)
                    .status
                    .success()
            );
            assert!(!output.exists());
        };
        let actual_root = source.join("prisma-actual");
        fs::rename(&root, &actual_root).unwrap();
        symlink(&actual_root, &root).unwrap();
        check();
        fs::remove_file(&root).unwrap();
        fs::rename(&actual_root, &root).unwrap();
        let actual_migrations = root.join("migrations-actual");
        fs::rename(&migrations, &actual_migrations).unwrap();
        check();
        symlink(&actual_migrations, &migrations).unwrap();
        check();
        fs::remove_file(&migrations).unwrap();
        fs::rename(&actual_migrations, &migrations).unwrap();
        let actual_sql = sql.with_extension("sql-actual");
        fs::rename(&sql, &actual_sql).unwrap();
        check();
        symlink(&actual_sql, &sql).unwrap();
        check();
        fs::remove_file(&sql).unwrap();
        assert!(Command::new("mkfifo").arg(&sql).status().unwrap().success());
        check();
        fs::remove_file(&sql).unwrap();
        fs::rename(&actual_sql, &sql).unwrap();
    }
}
