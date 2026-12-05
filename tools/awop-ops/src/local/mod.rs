mod control_plane;
mod database;
mod db_tests;
mod environment;
mod https;
mod setup;

use serde_json::Value;
use std::io::Write;
use std::os::unix::fs::{MetadataExt, PermissionsExt};
use std::{collections::BTreeMap, fs, path::Path};

type Result<T> = std::result::Result<T, String>;
type Env = BTreeMap<String, String>;

pub fn run(cmd: &str, args: &[String]) -> Result<()> {
    let root = std::env::current_dir().map_err(|_| "Local workspace unavailable.")?;
    if matches!(
        cmd,
        "local-control-plane" | "local-db-migrate" | "local-db-test"
    ) {
        let directory = match args {
            [] => Path::new("../awop-control-plane"),
            [directory] => Path::new(directory),
            _ => return Err(format!("Usage: awop-ops {cmd} [repository-directory]")),
        };
        let repository = root
            .join(directory)
            .canonicalize()
            .map_err(|_| "Control Plane repository unavailable.")?;
        return match cmd {
            "local-db-test" => db_tests::run(&repository),
            "local-db-migrate" => control_plane::migrate(&repository),
            _ => control_plane::start(&repository),
        };
    }
    if cmd == "local-web" {
        return https::web(&root);
    }
    // Serialize cooperating writers across both local-config and local-https.
    let directory = fs::File::open(&root).map_err(|_| "Could not open local workspace.")?;
    directory
        .lock()
        .map_err(|_| "Could not lock local workspace.")?;
    if cmd == "local-https" {
        return https::configure(&root, args);
    }
    println!("{}", setup::configure(&root)?);
    Ok(())
}

fn status(path: &Path, label: &str) -> Result<Option<fs::Metadata>> {
    match fs::symlink_metadata(path) {
        Ok(meta) if meta.is_symlink() => Err(format!("{label} must not be a symbolic link.")),
        Ok(meta) => Ok(Some(meta)),
        Err(err) if err.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(_) => Err(format!("Could not inspect {label}.")),
    }
}
fn read(path: &Path, label: &str) -> Result<Option<String>> {
    let Some(meta) = status(path, label)? else {
        return Ok(None);
    };
    if !meta.is_file() {
        return Err(format!("{label} must be a regular file."));
    }
    fs::read_to_string(path)
        .map(Some)
        .map_err(|_| format!("Could not read {label}."))
}
fn required(path: &Path, label: &str) -> Result<String> {
    read(path, label)?.ok_or_else(|| format!("{label} is missing."))
}
fn package(path: &Path, name: &str, label: &str) -> Result<()> {
    let label = format!("{label}/package.json");
    let v: Value = serde_json::from_str(&required(&path.join("package.json"), &label)?)
        .map_err(|_| format!("{label} must contain valid JSON."))?;
    if v["name"] != name {
        return Err(format!(
            "{} is not the expected {name} repository.",
            label.trim_end_matches("/package.json")
        ));
    }
    Ok(())
}
fn ignored(path: &Path, rule: &str, label: &str) -> Result<()> {
    if required(&path.join(".gitignore"), label)?
        .lines()
        .any(|l| l.trim() == rule)
    {
        Ok(())
    } else {
        Err(format!(
            "{label} must ignore {rule} before local secrets are created."
        ))
    }
}

struct Update {
    path: std::path::PathBuf,
    before: Option<String>,
    after: String,
    mode: u32,
}
impl Update {
    fn new(path: std::path::PathBuf, before: Option<String>, after: String, mode: u32) -> Self {
        Self {
            path,
            before,
            after,
            mode,
        }
    }
}

fn put(path: &Path, content: &str, mode: u32, replace: bool) -> std::io::Result<()> {
    let mut tmp = tempfile::NamedTempFile::new_in(path.parent().expect("configuration parent"))?;
    tmp.write_all(content.as_bytes())?;
    tmp.as_file()
        .set_permissions(fs::Permissions::from_mode(mode))?;
    tmp.as_file().sync_all()?;
    if replace {
        tmp.persist(path)?;
    } else {
        tmp.persist_noclobber(path)?;
    }
    Ok(())
}
fn apply(updates: &[Update]) -> Result<()> {
    let mut applied = Vec::new();
    for change in updates {
        let result = (|| {
            let before = read(&change.path, "Local configuration")?;
            if before != change.before {
                return Err("Local configuration changed during setup.".to_string());
            }
            let mode = status(&change.path, "Local configuration")?.map(|s| s.mode() & 0o777);
            put(
                &change.path,
                &change.after,
                change.mode,
                change.before.is_some(),
            )
            .map_err(|_| "Local configuration update failed.".to_string())?;
            Ok(mode)
        })();
        match result {
            Ok(mode) => applied.push((change, mode)),
            Err(message) => {
                for (previous, mode) in applied.into_iter().rev() {
                    if read(&previous.path, "Local configuration")?.as_ref()
                        != Some(&previous.after)
                    {
                        return Err("Local configuration changed during rollback; inspect configuration before starting.".into());
                    }
                    let restored = if let Some(contents) = &previous.before {
                        put(&previous.path, contents, mode.unwrap_or(0o600), true)
                    } else {
                        fs::remove_file(&previous.path)
                    };
                    if restored.is_err() {
                        return Err("Local configuration restoration failed; repair local configuration before starting.".into());
                    }
                }
                return Err(message);
            }
        }
    }
    Ok(())
}
