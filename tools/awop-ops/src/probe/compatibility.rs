use super::*;
use serde_json::json;
use std::os::unix::fs::symlink;
const PRIOR: &str = "372812c43da5d886f453c1e7d065cc2fccbe1742";
const TARGET: &str = "826c29822af8426c4cb3954571fe8f37ce43d89d";
const PROBE: &str = "tests/integration/awop-08-04-baseline-draft-persistence.test.ts";
const TEST: &str = "an expired ACTIVE binding cannot claim a new Draft";
const OPT: &str = "AWOP_DEPLOYMENT_COMPATIBILITY_TEST_OPT_IN";
const USAGE: &str = "Usage: npm run test:deployment:compatibility -- --source-repository <local-awop-control-plane-checkout>";
const FAILED: &str = "The compatibility probe failed; details and connection data were suppressed.";
const GENERATE_URL: &str =
    "postgresql://localhost:5432/awop_deploy_contract_test_generate?schema=public";

fn export_prior(root: &Path, dest: &Path) -> Result<()> {
    // Read the fixed tracked files in one local Git call, before compiling in isolation.
    let bytes = git(
        root,
        &["archive", "--format=tar", PRIOR, "--", "src", PROBE],
    )?;
    let entries = tar::Archive::new(bytes.as_slice());
    let mut archive = entries;
    let error = "The prior application source tree contains an unsupported entry.";
    for member in archive.entries().map_err(|_| error)? {
        let mut entry = member.map_err(|_| error)?;
        if entry.header().entry_type().is_pax_global_extensions() {
            continue;
        }
        let path = entry.path().map_err(|_| error)?.into_owned();
        if !path
            .components()
            .all(|p| matches!(p, std::path::Component::Normal(_)))
        {
            return Err(error.into());
        }
        if entry.header().entry_type().is_dir() {
            continue;
        }
        if !(path.starts_with("src") || path == Path::new(PROBE))
            || !entry.header().entry_type().is_file()
            || entry.header().mode().map_err(|_| error)? & 0o111 != 0
        {
            return Err(error.into());
        }
        let dst = dest.join(path);
        fs::create_dir_all(dst.parent().unwrap()).map_err(|_| FAILED)?;
        let mut file = fs::File::create_new(dst).map_err(|_| FAILED)?;
        io::copy(&mut entry, &mut file).map_err(|_| FAILED)?;
    }
    let file = dest.join(PROBE);
    let original = fs::read_to_string(&file)
        .map_err(|_| "The fixed prior-commit integration test is unavailable.")?;
    let guard = r#"databaseName === "awop_test""#;
    if !original.contains(guard) {
        return Err("The prior integration fixture safety guard changed; inspect before adapting the probe.".into());
    }
    let seed =
        "  return { context, analysisBindingId: analysisBinding.analysisBindingId, taskId };";
    if !original.contains(seed) {
        return Err(
            "The prior integration fixture no longer seeds the expected Analysis Binding.".into(),
        );
    }
    let assertion = r#"  const rows = await database().$queryRaw<Array<{ runner_delegation_state: string }>>`SELECT runner_delegation_state FROM analysis_bindings WHERE analysis_binding_id = ${analysisBinding.analysisBindingId}`;
  assert.equal(rows[0]?.runner_delegation_state, "PENDING");
"#;
    let configured = original
        .replacen(guard, "databaseNamePattern.test(databaseName)", 1)
        .replacen(seed, &format!("{assertion}{seed}"), 1);
    write(
        &file,
        format!("const databaseNamePattern = /{DB_PATTERN}/u;\n{configured}").as_bytes(),
    )
}
fn link_modules(root: &Path, dest: &Path) -> Result<PathBuf> {
    let modules = dest.join("node_modules");
    let source = root.join("node_modules");
    fs::create_dir_all(modules.join(".prisma")).map_err(|_| FAILED)?;
    fs::create_dir(modules.join("@prisma")).map_err(|_| FAILED)?;
    for scope in ["", "@prisma"] {
        for entry in fs::read_dir(source.join(scope)).map_err(|_| FAILED)? {
            let entry = entry.map_err(|_| FAILED)?;
            let name = entry.file_name();
            if scope.is_empty() && (name == ".prisma" || name == "@prisma") {
                continue;
            }
            let target = modules.join(scope).join(&name);
            if scope == "@prisma" && name == "client" {
                // The old generator writes into this copy. All other modules are read-only consumers.
                if !Command::new("cp")
                    .arg("-R")
                    .arg(entry.path())
                    .arg(&target)
                    .stderr(Stdio::null())
                    .status()
                    .is_ok_and(|s| s.success())
                {
                    return Err(FAILED.into());
                }
            } else {
                symlink(entry.path(), target).map_err(|_| FAILED)?;
            }
        }
    }
    Ok(modules)
}
fn stage(label: &str, cmd: &mut Command) -> Result<Vec<u8>> {
    let out=cmd.output().map_err(|_|format!("Compatibility probe stage '{label}' failed (exit code unavailable); command output and connection data were suppressed."))?;
    if !out.status.success() {
        let code = out
            .status
            .code()
            .map(|n| n.to_string())
            .unwrap_or_else(|| "unavailable".into());
        return Err(format!(
            "Compatibility probe stage '{label}' failed (exit code {code}); command output and connection data were suppressed."
        ));
    }
    Ok(out.stdout)
}
fn exercise(root: &Path, app: &Path, db: &str) -> Result<()> {
    export_prior(root, app)?;
    schema(root, TARGET, app)?;
    let prior = schema(root, PRIOR, &app.join("prior-schema"))?;
    let modules = link_modules(root, app)?;
    stage(
        "generate prior Prisma Client",
        node()
            .current_dir(app)
            .env("DATABASE_URL", GENERATE_URL)
            .env("PRISMA_GENERATE_SKIP_AUTOINSTALL", "1")
            .arg(modules.join("prisma/build/index.js"))
            .arg("generate")
            .arg(format!("--schema={}", prior.dir.display())),
    )?;
    let mut config: Value =
        serde_json::from_slice(&snapshot(root, PRIOR, "tsconfig.control-plane-tests.json")?)
            .map_err(|_| FAILED)?;
    if !config["compilerOptions"].is_object() {
        return Err("The prior Control Plane test compiler configuration is invalid.".into());
    }
    let dist = app.join("dist");
    config["compilerOptions"]["rootDir"] = json!(app);
    config["compilerOptions"]["outDir"] = json!(dist);
    config["compilerOptions"]["incremental"] = json!(false);
    config["include"] = json!([PROBE]);
    config["exclude"] = json!(["node_modules", "dist"]);
    let path = app.join("tsconfig.compatibility-probe.json");
    write(&path, config.to_string().as_bytes())?;
    write(
        &app.join("package.json"),
        br#"{"private":true,"type":"module"}"#,
    )?;
    stage(
        "compile prior Application test",
        node()
            .current_dir(app)
            .arg(modules.join("typescript/bin/tsc"))
            .arg("-p")
            .arg(path),
    )?;
    stage(
        "rewrite compiled import aliases",
        node()
            .current_dir(app)
            .arg(root.join("dist/import-alias-tool/scripts/quality/rewrite-import-aliases.js"))
            .arg("--repository-root")
            .arg(app)
            .arg("--root-dir")
            .arg(app)
            .arg("--out-dir")
            .arg(&dist),
    )?;
    let output = stage(
        "run prior Application integration test",
        node()
            .current_dir(app)
            .env("CI", "1")
            .env("RUN_DATABASE_INTEGRATION", "1")
            .env("TEST_DATABASE_URL", db)
            .args(["--test", "--test-reporter=tap"])
            .arg(format!("--test-name-pattern={TEST}"))
            .arg(dist.join(PROBE).with_extension("js")),
    )?;
    let tap = String::from_utf8_lossy(&output);
    if !["# tests 1", "# pass 1", "# fail 0", "# skipped 0"]
        .iter()
        .all(|v| tap.lines().any(|line| line == *v))
    {
        return Err("The prior Application compatibility test was skipped or did not report exactly one passing test.".into());
    }
    Ok(())
}
pub(super) fn run(args: &[String]) -> Result<()> {
    if args == ["--help"] {
        println!(
            "{USAGE}\nRequired local environment: {OPT}=yes and {DB}=<dedicated-loopback-postgresql-url>"
        );
        return Ok(());
    }
    if env::var(OPT).as_deref() != Ok("yes") {
        return Err(format!(
            "This check requires explicit opt-in via {OPT}=yes."
        ));
    }
    let db = env::var(DB)
        .ok()
        .filter(|s| !s.is_empty())
        .ok_or_else(|| format!("Set {DB} to a disposable local PostgreSQL database."))?;
    let target = target(&db)?;
    let [key, path] = args else {
        return Err(USAGE.into());
    };
    if key != "--source-repository" {
        return Err(USAGE.into());
    }
    let root = source(path)?;
    for sha in [PRIOR, TARGET] {
        git(&root, &["cat-file", "-e", &format!("{sha}^{{commit}}")])?;
    }
    println!(
        "Fixed-commit local Application compatibility probe\nTarget: loopback PostgreSQL database {}; one random test schema will be created and removed.\nSource: prior {} Application and target {} Prisma schema.\nThe probe compiles and runs one prior-release integration case; it does not modify the Control Plane checkout.",
        target.name,
        &PRIOR[..12],
        &TARGET[..12]
    );
    if !confirm(&target.name, "compatibility probe")? {
        println!("Cancelled. No database connection was made.");
        return Ok(());
    }
    let tmp = tempfile::Builder::new()
        .prefix("awop-local-application-compatibility-")
        .tempdir()
        .map_err(|_| FAILED)?;
    let app = tmp.path().join("prior-application");
    fs::create_dir(&app).map_err(|_| FAILED)?;
    let result = exercise(&root, &app, &db);
    tmp.close().map_err(|_|"Temporary Application source cleanup failed; inspect only the probe's OS temporary directory before reuse.")?;
    result?;
    println!(
        "One prior Application Analysis Binding write passed against the target Migration schema; zero compatibility tests were skipped, and the generated PENDING default was observed."
    );
    Ok(())
}
