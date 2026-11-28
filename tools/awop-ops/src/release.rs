use flate2::read::GzDecoder;
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::{
    collections::{BTreeMap, BTreeSet},
    fs,
    io::Read,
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
