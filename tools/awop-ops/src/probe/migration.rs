use super::*;
const USAGE: &str =
    "Usage: provide --source-repository, --prior-commit, and --target-commit once each.";
const OPT: &str = "AWOP_DEPLOYMENT_MIGRATION_TEST_OPT_IN";
const RESET: &[u8] = b"DROP SCHEMA IF EXISTS public CASCADE;\nCREATE SCHEMA public;\n";

fn runtime(root: &Path, prior: &str, next: &str) -> Result<PathBuf> {
    let mut versions = Vec::new();
    for commit in [prior, next] {
        let invalid = "The selected Control Plane commit has no readable npm lockfile.";
        let lock: Value = serde_json::from_slice(
            &snapshot(root, commit, "package-lock.json").map_err(|_| invalid)?,
        )
        .map_err(|_| invalid)?;
        for package in ["prisma", "@prisma/engines"] {
            let path = format!("node_modules/{package}");
            let pinned = lock["packages"][&path]["version"].as_str().ok_or(
                "The selected Control Plane lockfile does not pin Prisma and its engines.",
            )?;
            versions.push((path, pinned.to_owned()));
        }
    }
    let bad =
        "Both commits must use the same installed, lockfile-pinned Prisma CLI and engine versions.";
    for (path, pinned) in &versions {
        let bytes = fs::read(root.join(path).join("package.json")).map_err(
            |_| "Install the lockfile-pinned Control Plane dependencies before running this check.",
        )?;
        let pkg: Value = serde_json::from_slice(&bytes)
            .map_err(|_| "The installed Control Plane dependency version could not be verified.")?;
        if pkg["version"] != *pinned {
            return Err(bad.into());
        }
    }
    let cli = root.join("node_modules/prisma/build/index.js");
    if !cli.is_file() {
        return Err(bad.into());
    }
    let v = node()
        .arg("-p")
        .arg("process.versions.node")
        .output()
        .map_err(|_| bad)?;
    let version = String::from_utf8_lossy(&v.stdout);
    let parts: Vec<_> = version.trim().split('.').collect();
    if !v.status.success()
        || parts.first() != Some(&"24")
        || !parts
            .get(1)
            .and_then(|n| n.parse::<u32>().ok())
            .is_some_and(|n| n >= 14)
    {
        return Err("Run this check with Node.js 24.14 or newer in the 24.x line.".into());
    }
    Ok(cli)
}
fn stage(
    label: &str,
    cli: &Path,
    schema: &Schema,
    db: &str,
    args: &[&str],
    reset: bool,
) -> Result<()> {
    let bad = || format!("{label} failed; Prisma output was suppressed.");
    let mut cmd = node();
    cmd.env("CI", "1")
        .env("DATABASE_URL", db)
        .arg(cli)
        .args(args)
        .arg(format!("--schema={}", schema.dir.display()))
        .current_dir(&schema.dir)
        .stdout(Stdio::null());
    if reset {
        cmd.stdin(Stdio::piped());
    }
    let mut child = cmd.spawn().map_err(|_| bad())?;
    let written = if reset {
        child.stdin.take().unwrap().write_all(RESET)
    } else {
        Ok(())
    };
    let ok = child.wait().map_err(|_| bad())?.success();
    if !ok || written.is_err() {
        return Err(bad());
    }
    println!("{label}: succeeded");
    Ok(())
}
pub(super) fn run(args: &[String]) -> Result<()> {
    if args == ["--help"] {
        println!(
            "Usage: npm run test:deployment:migrations -- --source-repository <local-awop-control-plane-checkout> --prior-commit <full-sha> --target-commit <full-sha>\nRequired local environment: {OPT}=yes and {DB}=<dedicated-loopback-postgresql-url>"
        );
        return Ok(());
    }
    if env::var(OPT).as_deref() != Ok("yes") {
        return Err(format!(
            "This check requires an explicit opt-in. Set {OPT}=yes after reviewing the reset scope."
        ));
    }
    let mut values = BTreeMap::new();
    for pair in args.chunks(2) {
        let [key, val] = pair else {
            return Err(USAGE.into());
        };
        if !matches!(
            key.as_str(),
            "--source-repository" | "--prior-commit" | "--target-commit"
        ) || val.starts_with("--")
            || values.insert(key.as_str(), val.as_str()).is_some()
        {
            return Err(USAGE.into());
        }
    }
    if values.len() != 3 {
        return Err(USAGE.into());
    }
    let prior = values["--prior-commit"].to_ascii_lowercase();
    let next = values["--target-commit"].to_ascii_lowercase();
    if prior == next
        || ![&prior, &next]
            .iter()
            .all(|s| s.len() == 40 && s.bytes().all(|b| b.is_ascii_hexdigit()))
    {
        return Err("Prior and target commits must be distinct full Git commit SHAs.".into());
    }
    let db=env::var(DB).ok().filter(|s|!s.is_empty()).ok_or_else(||format!("Set {DB} to a disposable local PostgreSQL database. This check does not use DATABASE_URL."))?;
    let target = target(&db)?;
    let root = source(values["--source-repository"])?;
    for sha in [&prior, &next] {
        git(&root, &["cat-file", "-e", &format!("{sha}^{{commit}}")])?;
    }
    git(&root, &["merge-base", "--is-ancestor", &prior, &next]).map_err(
        |_| "The prior commit must be an ancestor of the target commit in the local checkout.",
    )?;
    let cli = runtime(&root, &prior, &next)?;
    let tmp = tempfile::Builder::new()
        .prefix("awop-local-migration-verification-")
        .tempdir()
        .map_err(|_| FILE_ERROR)?;
    let old = schema(&root, &prior, &tmp.path().join("prior"))?;
    let new = schema(&root, &next, &tmp.path().join("target"))?;
    if old.lock != new.lock {
        return Err(
            "The Prisma Migration lock changed between the prior and target commits.".into(),
        );
    }
    let mut current = new.migrations.iter();
    for (name, hash) in &old.migrations {
        let Some((n, h)) = current.next().filter(|(n, _)| *n == name) else {
            return Err(
                "A previous Migration was removed or reordered in the target source.".into(),
            );
        };
        let _ = n;
        if h != hash {
            return Err("A previous Migration was modified in the target source.".into());
        }
    }
    stage(
        "Prior Control Plane schema validation",
        &cli,
        &old,
        &db,
        &["validate"],
        false,
    )?;
    stage(
        "Target Control Plane schema validation",
        &cli,
        &new,
        &db,
        &["validate"],
        false,
    )?;
    println!(
        "Prior commit: {prior}\nTarget commit: {next}\nMigration tree: {} prior, {} target, {} target-only; prior SQL and lock are unchanged and ordered.",
        old.migrations.len(),
        new.migrations.len(),
        new.migrations.len() - old.migrations.len()
    );
    println!(
        "Local PostgreSQL Migration check\nTarget: {}:{}/{}, schema public\nEffect: schema public will be dropped and recreated before both paths and after the check.\nThe check reads the selected Control Plane commits and writes temporary files only under the OS temp directory.",
        target.hostname, target.port, target.name
    );
    if !confirm(&target.name, "the database reset")? {
        println!("Cancelled. No database connection was made.");
        return Ok(());
    }
    let mut result = Ok(());
    for (name, schema, args) in [
        (
            "Initial test schema cleanup",
            &new,
            ["db", "execute", "--stdin"].as_slice(),
        ),
        (
            "Clean target Migration deploy",
            &new,
            &["migrate", "deploy"],
        ),
        (
            "Clean target Migration status",
            &new,
            &["migrate", "status"],
        ),
        (
            "Upgrade path schema cleanup",
            &old,
            &["db", "execute", "--stdin"],
        ),
        ("Prior Migration deploy", &old, &["migrate", "deploy"]),
        ("Prior Migration status", &old, &["migrate", "status"]),
        ("Target Migration upgrade", &new, &["migrate", "deploy"]),
        (
            "Target Migration status after upgrade",
            &new,
            &["migrate", "status"],
        ),
    ] {
        result = stage(name, &cli, schema, &db, args, args.first() == Some(&"db"));
        if result.is_err() {
            break;
        }
    }
    let cleanup = stage(
        "Final test schema cleanup",
        &cli,
        &new,
        &db,
        &["db", "execute", "--stdin"],
        true,
    );
    if cleanup.is_err() {
        if let Err(reason) = result {
            eprintln!("{reason}");
        }
        return Err("Final test schema cleanup failed. Do not reuse this database until it is manually inspected and cleaned.".into());
    }
    tmp.close().map_err(|_|"Temporary source cleanup failed; remove only this check's OS temporary directory after inspection.")?;
    result?;
    println!("Clean and prior-to-target Migration checks passed; the test schema is empty.");
    Ok(())
}
