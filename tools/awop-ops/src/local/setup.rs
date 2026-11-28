use super::{
    database::Connections,
    environment::{PLACEHOLDER, get, origin, parse},
    *,
};
use base64::{Engine, engine::general_purpose::STANDARD};
use serde_json::json;
use std::{collections::BTreeSet, io::Read, os::unix::fs::DirBuilderExt};

const HMAC: [(&str, &str); 4] = [
    (
        "AWOP_APPLICATION_SESSION_HMAC_CREDENTIAL",
        "application-session",
    ),
    ("AWOP_OAUTH_STATE_HMAC_CREDENTIAL", "oauth-state"),
    ("AWOP_RUNNER_DEVICE_HMAC_CREDENTIAL", "runner-device"),
    (
        "AWOP_CONFIRMATION_CODE_HMAC_CREDENTIAL",
        "confirmation-code",
    ),
];
const CREATED: &str = "Local configuration created. Existing files were not overwritten; the database was not started.";
const UPDATED: &str = "Local configuration synchronized. Existing files were preserved; the database was not started.";
const VALID: &str = "Existing local configuration validated.";

pub(super) fn random() -> Result<[u8; 32]> {
    let mut bytes = [0; 32];
    fs::File::open("/dev/urandom")
        .and_then(|mut f| f.read_exact(&mut bytes))
        .map_err(|_| "Could not generate local configuration.")?;
    Ok(bytes)
}
fn current_key(contents: &str, label: &str) -> Result<String> {
    let v: Value =
        serde_json::from_str(contents).map_err(|_| format!("{label} must contain valid JSON."))?;
    if !v.is_object() {
        return Err(format!("{label} must contain a JSON object."));
    }
    let invalid = || format!("{label} must contain a valid currentVersion and keys object.");
    let version = v["currentVersion"]
        .as_f64()
        .filter(|n| n.fract() == 0. && (1.0..=9007199254740991.0).contains(n))
        .ok_or_else(invalid)? as u64;
    let keys = v["keys"].as_object().ok_or_else(invalid)?;
    if !(1..=2).contains(&keys.len()) {
        return Err(format!("{label} must contain one or two versioned keys."));
    }
    for (n, k) in keys {
        let key = k
            .as_str()
            .ok_or_else(|| format!("{label} contains an invalid versioned key."))?;
        if n.is_empty()
            || n.starts_with('0')
            || !n.bytes().all(|c| c.is_ascii_digit())
            || key.len() % 4 != 0
            || !key
                .bytes()
                .all(|c| c.is_ascii_alphanumeric() || matches!(c, b'+' | b'/' | b'='))
        {
            return Err(format!("{label} contains an invalid versioned key."));
        }
        if !STANDARD
            .decode(key)
            .is_ok_and(|raw| raw.len() >= 32 && STANDARD.encode(raw) == key)
        {
            return Err(format!(
                "{label} contains a key shorter than 32 bytes or invalid Base64."
            ));
        }
    }
    keys.get(&version.to_string())
        .and_then(Value::as_str)
        .map(str::to_owned)
        .ok_or_else(|| format!("{label} does not contain its current key version."))
}

pub(super) fn existing(
    cp: &Path,
    environment: &str,
    local: &str,
    postgres: Option<&str>,
    sync: bool,
    updates: &mut Vec<Update>,
) -> Result<String> {
    let label = "awop-control-plane/.env.local";
    let opt = cp.join("opt");
    if !status(&opt, "awop-control-plane/opt")?.is_some_and(|s| s.is_dir()) {
        return Err("awop-control-plane/opt must be a directory.".into());
    }
    let settings = Connections::from_env(
        &parse(environment, "awop-control-plane/.env")?,
        "awop-control-plane/.env",
    )?;
    let local = parse(local, label)?;
    let other = Connections::from_env(&local, label)?;
    if settings.development != other.development || settings.test != other.test {
        return Err(
            "awop-control-plane/.env and .env.local must use the same local database URLs.".into(),
        );
    }
    let configured_opt = std::path::absolute(get(&local, "CREDENTIALS_DIRECTORY", label)?)
        .map_err(|_| format!("{label} must point to the local opt credentials."))?;
    // macOS exposes the same temporary workspace through /var and /private/var.
    let same_parent = configured_opt
        .parent()
        .and_then(|p| fs::canonicalize(p).ok())
        == Some(fs::canonicalize(cp).map_err(|_| "Could not inspect Control Plane workspace.")?);
    if get(&local, "AWOP_AUTH_HMAC_ENVIRONMENT", label)? != "development"
        || configured_opt.file_name() != opt.file_name()
        || !same_parent
        || get(&local, "AWOP_DATABASE_URL_CREDENTIAL", label)? != "database-url"
    {
        return Err(format!("{label} must point to the local opt credentials."));
    }
    let app = get(&local, "APP_BASE_URL", label)?;
    origin(app, false)?;
    for (key, name) in HMAC {
        if get(&local, key, label)? != name {
            return Err(format!("{label} must map {key} to {name}."));
        }
    }
    let path = opt.join("database-url");
    let cred = read(&path, "awop-control-plane/opt/database-url")?;
    let mut seen = BTreeSet::new();
    for (_, name) in HMAC {
        let label = format!("awop-control-plane/opt/{name}");
        let key = current_key(&required(&opt.join(name), &label)?, &label)?;
        if !seen.insert(key) {
            return Err("Each HMAC credential must use a different key.".into());
        }
    }
    if let Some(pg) = postgres {
        let pg = Connections::from_postgres(pg)?;
        if pg.development != settings.development || pg.test != settings.test {
            return Err(".env.postgres.local and Control Plane database URLs must match.".into());
        }
    }
    let expected = format!("{}\n", settings.development);
    if cred.as_ref() != Some(&expected)
        || !status(&path, "awop-control-plane/opt/database-url")?
            .is_some_and(|s| s.mode() & 0o777 == 0o600)
    {
        if !sync {
            return Err(
                "Local database credential is not synchronized; run make local-config first."
                    .into(),
            );
        }
        updates.push(Update::new(path, cred, expected, 0o600));
    }
    Ok(app.into())
}
fn local_contents(template: Option<&str>, values: &[(&str, &str)]) -> Result<String> {
    let mut out = Vec::new();
    let mut seen = BTreeSet::new();
    if let Some(template) = template {
        let parsed = parse(template, "awop-control-plane/.env.example")?;
        for line in template.split('\n').map(|l| l.trim_end_matches('\r')) {
            let trimmed = line.trim();
            if !trimmed.starts_with('#')
                && let Some((k, _)) = trimmed.split_once('=')
            {
                let k = k.trim();
                if let Some((key, value)) = values.iter().find(|(key, _)| *key == k) {
                    seen.insert(*key);
                    out.push(format!("{key}={value}"));
                    continue;
                }
                if parsed.get(k).is_some_and(|v| PLACEHOLDER.is_match(v)) {
                    return Err(format!(
                        "awop-control-plane/.env.example contains an unresolved placeholder for {k}."
                    ));
                }
            }
            out.push(line.to_string());
        }
    }
    for (k, v) in values {
        if !seen.contains(k) {
            out.push(format!("{k}={v}"));
        }
    }
    Ok(format!("{}\n", out.join("\n").trim_end_matches('\n')))
}

pub(super) fn configure(root: &Path) -> Result<&'static str> {
    let parent = root.parent().ok_or("Invalid workspace.")?;
    let cp = parent.join("awop-control-plane");
    let web = parent.join("awop-web");
    let runner = parent.join("awop-runner");
    let protocol = parent.join("awop-protocol");
    for (path, name, label) in [
        (
            root,
            "ai-worker-operations-platform",
            "specification repository",
        ),
        (&cp, "@awop/control-plane", "awop-control-plane"),
        (&web, "@awop/web", "awop-web"),
        (&runner, "@awop/runner", "awop-runner"),
        (&protocol, "@awop/protocol", "awop-protocol"),
    ] {
        package(path, name, label)?;
    }
    for (path, rule, label) in [
        (root, ".env*", ".gitignore"),
        (&cp, ".env*", "awop-control-plane/.gitignore"),
        (&cp, "/opt/", "awop-control-plane/.gitignore"),
        (&runner, ".env*", "awop-runner/.gitignore"),
    ] {
        ignored(path, rule, label)?;
    }
    let pg = read(&root.join(".env.postgres.local"), ".env.postgres.local")?;
    let env = read(&cp.join(".env"), "awop-control-plane/.env")?;
    let local = read(&cp.join(".env.local"), "awop-control-plane/.env.local")?;
    let webpath = web.join(".env.local");
    let webenv = read(&webpath, "awop-web/.env.local")?;
    let template = read(&cp.join(".env.example"), "awop-control-plane/.env.example")?;
    let rpath = runner.join(".env.runner.local");
    let renv = read(&rpath, "awop-runner/.env.runner.local")?;
    let rtemplate = read(
        &runner.join(".env.runner.example"),
        "awop-runner/.env.runner.example",
    )?;
    let mut runner_change = None;
    if let Some(raw) = renv.as_deref().filter(|_| renv != rtemplate) {
        let label = "awop-runner/.env.runner.local";
        origin(get(&parse(raw, label)?, "CONTROL_SERVER_URL", label)?, true)?;
    } else {
        runner_change = Some(Update::new(
            rpath,
            renv,
            "CONTROL_SERVER_URL=http://127.0.0.1:3001\n".into(),
            0o600,
        ));
    }
    let opt = cp.join("opt");
    let meta = status(&opt, "awop-control-plane/opt")?;
    if meta.as_ref().is_some_and(|m| !m.is_dir()) {
        return Err("awop-control-plane/opt must be a directory.".into());
    }
    let secrets_present = meta.is_some()
        && fs::read_dir(&opt)
            .map_err(|_| "Could not inspect awop-control-plane/opt.")?
            .next()
            .transpose()
            .map_err(|_| "Could not inspect awop-control-plane/opt.")?
            .is_some();
    let fresh = !secrets_present
        && [&local, &env]
            .iter()
            .all(|v| v.is_none() || **v == template);
    let mut updates = Vec::new();
    let result = if fresh {
        let settings = match pg.as_deref() {
            Some(content) => Connections::from_postgres(content)?,
            None => Connections::fresh()?,
        };
        if pg.is_none() {
            updates.push(Update::new(
                root.join(".env.postgres.local"),
                None,
                settings.serialize(),
                0o600,
            ));
        }
        let app = "http://127.0.0.1:3000";
        let mut values = vec![
            ("APP_BASE_URL", app),
            ("DATABASE_URL", &settings.development),
            ("TEST_DATABASE_URL", &settings.test),
            ("AWOP_AUTH_HMAC_ENVIRONMENT", "development"),
            (
                "CREDENTIALS_DIRECTORY",
                opt.to_str().ok_or("Invalid credential directory.")?,
            ),
            ("AWOP_DATABASE_URL_CREDENTIAL", "database-url"),
        ];
        values.extend(HMAC);
        values.extend([
            (
                "AWOP_GITHUB_OAUTH_CLIENT_ID_CREDENTIAL",
                "github-oauth-client-id",
            ),
            (
                "AWOP_GITHUB_OAUTH_CLIENT_SECRET_CREDENTIAL",
                "github-oauth-client-secret",
            ),
        ]);
        let first = if env.is_some() {
            local_contents(env.as_deref(), &values)?
        } else {
            format!(
                "DATABASE_URL={}\nTEST_DATABASE_URL={}\n",
                settings.development, settings.test
            )
        };
        let second = local_contents(local.as_deref(), &values)?;
        updates.push(Update::new(cp.join(".env"), env, first, 0o600));
        updates.push(Update::new(cp.join(".env.local"), local, second, 0o600));
        if webenv.is_some() {
            return Err(
                "awop-web/.env.local already exists; existing local configuration was preserved."
                    .into(),
            );
        }
        updates.push(Update::new(
            webpath,
            None,
            format!("APP_BASE_URL={app}\n"),
            0o600,
        ));
        updates.push(Update::new(
            opt.join("database-url"),
            None,
            format!("{}\n", settings.development),
            0o600,
        ));
        for (_, name) in HMAC {
            let key = json!({"currentVersion":1,"keys":{"1":STANDARD.encode(random()?)}});
            updates.push(Update::new(opt.join(name), None, format!("{key}\n"), 0o600));
        }
        CREATED
    } else {
        let (Some(env), Some(local)) = (env, local) else {
            return Err(
                "Existing Control Plane configuration is incomplete; no local files were changed."
                    .into(),
            );
        };
        let app = existing(&cp, &env, &local, pg.as_deref(), true, &mut updates)?;
        let sync = !updates.is_empty();
        let web_created = webenv.is_none();
        if let Some(contents) = webenv.as_ref() {
            let values = parse(contents, "awop-web/.env.local")?;
            if let Some(old) = values.get("APP_BASE_URL") {
                if *old != app {
                    return Err("awop-web/.env.local APP_BASE_URL must match awop-control-plane/.env.local.".into());
                }
            } else {
                let separator = if contents.is_empty() || contents.ends_with('\n') {
                    ""
                } else {
                    "\n"
                };
                let next = format!("{contents}{separator}APP_BASE_URL={app}\n");
                let mode = fs::symlink_metadata(&webpath)
                    .map_err(|_| "Could not inspect Web configuration.")?
                    .mode()
                    & 0o777;
                updates.push(Update::new(webpath, webenv, next, mode));
            }
        } else {
            updates.push(Update::new(
                webpath,
                None,
                format!("APP_BASE_URL={app}\n"),
                0o600,
            ));
        }
        if sync || (!web_created && !updates.is_empty()) {
            UPDATED
        } else if web_created || runner_change.is_some() {
            CREATED
        } else {
            VALID
        }
    };
    updates.extend(runner_change);
    let created_dir = fresh && meta.is_none();
    if created_dir {
        fs::DirBuilder::new()
            .mode(0o700)
            .create(&opt)
            .map_err(|_| "Could not create credential directory.")?;
    }
    if fresh {
        fs::set_permissions(&opt, fs::Permissions::from_mode(0o700))
            .map_err(|_| "Could not restrict credential directory.")?;
    }
    if let Err(message) = apply(&updates) {
        if created_dir {
            let _ = fs::remove_dir(&opt);
        }
        return Err(message);
    }
    Ok(result)
}
