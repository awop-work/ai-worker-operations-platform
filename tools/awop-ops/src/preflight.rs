use serde_json::json;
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
    if !fs::symlink_metadata(bootstrap).map_err(|e| e.to_string())?.is_file() {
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
    let bytes = format!("{}\n", serde_json::to_string_pretty(&manifest).map_err(|e| e.to_string())?);
    file.write_all(bytes.as_bytes()).map_err(|e| e.to_string())?;
    println!(
        "{:x} {} {} {} {:x}",
        Sha256::digest(bytes.as_bytes()), commit, run_id, attempt, bootstrap_hash.finalize(),
    );
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::utf16_cmp;

    #[test]
    fn preflight_sorts_supplementary_names_like_javascript() {
        let mut names = ["models/\u{e000}.prisma", "models/\u{10000}.prisma"];
        names.sort_by(|a, b| utf16_cmp(a, b));
        assert_eq!(names, ["models/\u{10000}.prisma", "models/\u{e000}.prisma"]);
    }
}
