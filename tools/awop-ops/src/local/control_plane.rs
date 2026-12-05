use super::{Env, Result, environment::parse, required, setup, status};
use std::{os::unix::process::CommandExt, path::Path, process::Command};

const OAUTH_ID: &str = "AWOP_GITHUB_OAUTH_CLIENT_ID_CREDENTIAL";
const OAUTH_SECRET: &str = "AWOP_GITHUB_OAUTH_CLIENT_SECRET_CREDENTIAL";
const OAUTH_STATE: &str = "AWOP_OAUTH_STATE_HMAC_CREDENTIAL";

// Only configuration used by the server crosses into the child environment.
// Database URLs, passwords and other local tooling settings stay in their files.
const LOCAL_SETTINGS: &[&str] = &[
    "APP_BASE_URL",
    "CREDENTIALS_DIRECTORY",
    "AWOP_DATABASE_URL_CREDENTIAL",
    "AWOP_AUTH_HMAC_ENVIRONMENT",
    "AWOP_APPLICATION_SESSION_HMAC_CREDENTIAL",
    "AWOP_RUNNER_DEVICE_HMAC_CREDENTIAL",
    "AWOP_CONFIRMATION_CODE_HMAC_CREDENTIAL",
    OAUTH_STATE,
    OAUTH_ID,
    OAUTH_SECRET,
];
const OPTIONAL_SETTINGS: &[&str] = &[
    "AWOP_GITHUB_REPOSITORY_READ_TOKEN_CREDENTIAL",
    "AWOP_RUNNER_RELEASE_METADATA_FILE",
    "AWOP_MAILPIT_URL",
    "AWOP_RESEND_API_KEY_CREDENTIAL",
    "AWOP_REMOTE_CANCEL_CLAIM_TTL_MS",
    "AWOP_ADMISSION_HOLD_FILE",
    "AWOP_LOCAL_ADMISSION_POLICY",
    "AWOP_ARTIFACT_VOLUME_DIRECTORY",
    "AWOP_ARTIFACT_ENCRYPTION_KEY_CREDENTIAL",
    "AWOP_BACKUP_ENCRYPTION_KEY_CREDENTIAL",
    "AWOP_BACKUP_DELETION_SOCKET",
    "AWOP_LIVENESS_CONCURRENCY",
    "AWOP_LIVENESS_BATCH_SIZE",
    "AWOP_CANCEL_CONCURRENCY",
    "AWOP_CANCEL_BATCH_SIZE",
    "AWOP_RESULT_CONCURRENCY",
    "AWOP_RESULT_BATCH_SIZE",
    "AWOP_SAFETY_POLL_INTERVAL_MS",
    "AWOP_LOCAL_AUTOMATIC_ANALYSIS",
    "AWOP_LOCAL_SAFETY_REPORTS",
    "AWOP_LOCAL_SAFETY_LIVENESS",
    "AWOP_LOCAL_WORKFLOW_RECOVERY",
    "AWOP_LOCAL_ARTIFACT_RECOVERY",
];

fn oauth_configured(directory: &Path, values: &Env) -> Result<bool> {
    let present = |key: &str, default: &str| -> Result<bool> {
        let name = values.get(key).map(String::as_str).unwrap_or(default);
        if Path::new(name).file_name().and_then(|n| n.to_str()) != Some(name) {
            return Err("Invalid local GitHub OAuth credential filename.".into());
        }
        match status(&directory.join(name), "GitHub OAuth credential")? {
            Some(metadata) if !metadata.is_file() => {
                Err("Expected a regular GitHub OAuth credential file.".into())
            }
            entry => Ok(entry.is_some()),
        }
    };
    let id = present(OAUTH_ID, "github-oauth-client-id")?;
    let secret = present(OAUTH_SECRET, "github-oauth-client-secret")?;
    if id != secret {
        return Err(
            "Local GitHub OAuth requires both credential files; check make oauth-config.".into(),
        );
    }
    Ok(id)
}

fn local_settings(cp: &Path) -> Result<Env> {
    let base = required(&cp.join(".env"), "awop-control-plane/.env")?;
    let local = required(&cp.join(".env.local"), "awop-control-plane/.env.local")?;
    setup::existing(cp, &base, &local, None, false, &mut Vec::new())?;
    let mut values = parse(&base, "awop-control-plane/.env")?;
    values.extend(parse(&local, "awop-control-plane/.env.local")?);
    Ok(values)
}

pub(super) fn migrate(cp: &Path) -> Result<()> {
    let values = local_settings(cp)?;
    let error = Command::new("cargo")
        .current_dir(cp)
        .args([
            "run",
            "--locked",
            "--bin",
            "awop-db",
            "--",
            "apply-dev",
            "prisma/migrations",
        ])
        .env_remove("DATABASE_URL")
        .env_remove("TEST_DATABASE_URL")
        .env("CREDENTIALS_DIRECTORY", &values["CREDENTIALS_DIRECTORY"])
        .env(
            "AWOP_DATABASE_URL_CREDENTIAL",
            &values["AWOP_DATABASE_URL_CREDENTIAL"],
        )
        .exec();
    Err(format!(
        "Could not start the Rust database migration tool: {error}"
    ))
}

pub(super) fn start(cp: &Path) -> Result<()> {
    let mut values = local_settings(cp)?;
    if oauth_configured(&cp.join("opt"), &values)? {
        values
            .entry(OAUTH_SECRET.into())
            .or_insert_with(|| "github-oauth-client-secret".into());
    } else {
        for name in [OAUTH_STATE, OAUTH_ID, OAUTH_SECRET] {
            values.remove(name);
        }
    }

    let mut cmd = Command::new("cargo");
    cmd.current_dir(cp)
        .args([
            "run",
            "--locked",
            "--bin",
            "awop-control-plane",
            "--",
            "--local-dev",
        ])
        .env_remove("DATABASE_URL")
        .env_remove("TEST_DATABASE_URL");
    for &key in LOCAL_SETTINGS {
        cmd.env_remove(key);
        if let Some(value) = values.get(key) {
            cmd.env(key, value);
        }
    }
    for &key in OPTIONAL_SETTINGS {
        if std::env::var_os(key).is_none()
            && let Some(value) = values.get(key)
        {
            cmd.env(key, value);
        }
    }
    Err(format!(
        "Could not start the Rust Control Plane: {}",
        cmd.exec()
    ))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    #[test]
    fn oauth_is_optional_until_credential_files_are_present() {
        let dir = tempfile::tempdir().unwrap();
        let values = Env::new();
        assert!(!oauth_configured(dir.path(), &values).unwrap());
        fs::write(dir.path().join("github-oauth-client-id"), "fixture").unwrap();
        assert!(oauth_configured(dir.path(), &values).is_err());
        fs::write(dir.path().join("github-oauth-client-secret"), "fixture").unwrap();
        assert!(oauth_configured(dir.path(), &values).unwrap());
    }
}
