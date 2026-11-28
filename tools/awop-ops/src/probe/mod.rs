mod compatibility;
mod migration;
use regex::Regex;
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::{
    collections::BTreeMap,
    env, fs,
    io::{self, IsTerminal, Write},
    path::{Path, PathBuf},
    process::{Command, Stdio},
};
use url::Url;

type Result<T> = std::result::Result<T, String>;
const DB: &str = "AWOP_DEPLOYMENT_MIGRATION_TEST_DATABASE_URL";
const GIT_ERROR: &str =
    "Could not read the requested Control Plane commit from the local Git checkout.";
const SRC_ERROR: &str = "The source must be a local awop-control-plane checkout.";
const FILE_ERROR: &str = "Could not prepare temporary probe files.";
const DB_PATTERN: &str = r"^awop_deploy_contract_test_[a-z0-9][a-z0-9_]{0,31}$";

struct Target {
    hostname: String,
    port: u16,
    name: String,
}
fn target(value: &str) -> Result<Target> {
    let url = Url::parse(value)
        .map_err(|_| "The dedicated local PostgreSQL target is not a valid URL.")?;
    if !matches!(url.scheme(), "postgresql" | "postgres") {
        return Err("The dedicated test target must use PostgreSQL.".into());
    }
    let hostname = url
        .host_str()
        .unwrap_or_default()
        .trim_matches(['[', ']'])
        .to_ascii_lowercase();
    if !matches!(hostname.as_str(), "localhost" | "127.0.0.1" | "::1") {
        return Err("The dedicated test target must use localhost, 127.0.0.1, or ::1.".into());
    }
    if url.fragment().is_some_and(|s| !s.is_empty()) {
        return Err("The dedicated test target cannot include a URL fragment.".into());
    }
    let raw = url.path().trim_start_matches('/');
    let bad = "The dedicated test database name is invalid.";
    for (i, b) in raw.bytes().enumerate() {
        if b == b'%'
            && !raw
                .as_bytes()
                .get(i + 1..i + 3)
                .is_some_and(|s| s.iter().all(u8::is_ascii_hexdigit))
        {
            return Err(bad.into());
        }
    }
    let name = percent_encoding::percent_decode_str(raw)
        .decode_utf8()
        .map_err(|_| bad)?
        .into_owned();
    if !Regex::new(DB_PATTERN).unwrap().is_match(&name) || url.path().starts_with("//") {
        return Err("The database name must start with awop_deploy_contract_test.".into());
    }
    let mut query = url.query_pairs();
    if query
        .next()
        .is_some_and(|(k, v)| k != "schema" || v != "public")
        || query.next().is_some()
    {
        return Err("The dedicated test target may only select the public schema.".into());
    }
    let port = url.port().unwrap_or(5432);
    if port == 0 {
        return Err("The dedicated test target has an invalid PostgreSQL port.".into());
    }
    Ok(Target {
        hostname,
        port,
        name,
    })
}
fn confirm(name: &str, scope: &str) -> Result<bool> {
    if !io::stdin().is_terminal() || !io::stdout().is_terminal() {
        return Err(format!(
            "An interactive terminal is required for {scope} confirmation."
        ));
    }
    print!("Type {name} to continue: ");
    io::stdout().flush().map_err(|_| FILE_ERROR)?;
    let mut line = String::new();
    io::stdin().read_line(&mut line).map_err(|_| FILE_ERROR)?;
    Ok(line
        .strip_suffix('\n')
        .unwrap_or(&line)
        .trim_end_matches('\r')
        == name)
}
fn git(root: &Path, args: &[&str]) -> Result<Vec<u8>> {
    let out = Command::new("git")
        .arg("-C")
        .arg(root)
        .args(args)
        .stdin(Stdio::null())
        .stderr(Stdio::null())
        .output()
        .map_err(|_| GIT_ERROR)?;
    if !out.status.success() {
        return Err(GIT_ERROR.into());
    }
    Ok(out.stdout)
}
fn source(path: &str) -> Result<PathBuf> {
    let root = fs::canonicalize(path).map_err(|_| SRC_ERROR)?;
    if root.file_name().and_then(|s| s.to_str()) != Some("awop-control-plane") {
        return Err(SRC_ERROR.into());
    }
    let top = git(&root, &["rev-parse", "--show-toplevel"])?;
    if fs::canonicalize(String::from_utf8_lossy(&top).trim())
        .ok()
        .as_ref()
        != Some(&root)
    {
        return Err(
            "The source path must point to the root of the local Control Plane checkout.".into(),
        );
    }
    Ok(root)
}
fn snapshot(root: &Path, commit: &str, path: &str) -> Result<Vec<u8>> {
    git(root, &["show", &format!("{commit}:{path}")])
}
fn node() -> Command {
    let mut cmd = Command::new(env::var_os("npm_node_execpath").unwrap_or_else(|| "node".into()));
    cmd.env_clear()
        .env("PATH", env::var_os("PATH").unwrap_or_default())
        .env("HOME", env::var_os("HOME").unwrap_or_default())
        .env("TMPDIR", env::temp_dir())
        .stdin(Stdio::null())
        .stderr(Stdio::null());
    cmd
}

fn write(path: &Path, content: &[u8]) -> Result<()> {
    fs::create_dir_all(path.parent().unwrap()).map_err(|_| FILE_ERROR)?;
    fs::write(path, content).map_err(|_| FILE_ERROR.into())
}

struct Schema {
    dir: PathBuf,
    lock: String,
    migrations: BTreeMap<String, String>,
}
fn schema(root: &Path, commit: &str, dest: &Path) -> Result<Schema> {
    let listing = git(
        root,
        &[
            "ls-tree",
            "-r",
            "-z",
            "--full-tree",
            commit,
            "--",
            "prisma/schema.prisma",
            "prisma/models",
            "prisma/migrations",
        ],
    )?;
    let mut lock = None;
    let mut migrations = BTreeMap::new();
    let mut main = false;
    let sql = Regex::new(r"^prisma/migrations/([0-9]{14}_[A-Za-z0-9_-]+)/migration\.sql$").unwrap();
    for entry in listing.split(|b| *b == 0).filter(|s| !s.is_empty()) {
        let (meta, path) = entry_fields(entry)?;
        if let Some(model) = path.strip_prefix("prisma/models/") {
            if !model.ends_with(".prisma") {
                continue;
            }
            if model.contains('/') {
                return Err("The selected commit has an unsupported Prisma schema file.".into());
            }
        }
        verify_regular(meta)?;
        let bytes = snapshot(root, commit, path)?;
        match path {
            "prisma/schema.prisma" => main = true,
            "prisma/migrations/migration_lock.toml" => {
                lock = Some(format!("{:x}", Sha256::digest(&bytes)))
            }
            p if p.starts_with("prisma/models/") => (),
            p => {
                let capture = sql
                    .captures(p)
                    .ok_or("The selected commit has an unsupported Prisma Migration file.")?;
                migrations.insert(
                    capture[1].to_owned(),
                    format!("{:x}", Sha256::digest(&bytes)),
                );
            }
        }
        write(&dest.join(path), &bytes)?;
    }
    let bad = "The selected commit must contain a root Prisma schema, migration lock, and at least one Migration.";
    if !main || migrations.is_empty() {
        return Err(bad.into());
    }
    Ok(Schema {
        dir: dest.join("prisma"),
        lock: lock.ok_or(bad)?,
        migrations,
    })
}
fn entry_fields(entry: &[u8]) -> Result<(&str, &str)> {
    std::str::from_utf8(entry)
        .ok()
        .and_then(|s| s.split_once('\t'))
        .ok_or_else(|| "Invalid source tree entry.".into())
}
fn verify_regular(meta: &str) -> Result<()> {
    if meta.starts_with("100644 blob ") {
        Ok(())
    } else {
        Err("The selected Prisma schema and Migration files must be regular tracked files.".into())
    }
}
pub fn run(cmd: &str, args: &[String]) -> Result<()> {
    if cmd == "verify-migrations" {
        migration::run(args)
    } else {
        compatibility::run(args)
    }
}
