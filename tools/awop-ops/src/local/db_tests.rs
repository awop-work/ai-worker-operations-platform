use super::{Result, put, setup};
use base64::{Engine, engine::general_purpose::URL_SAFE_NO_PAD};
use std::{
    env,
    path::Path,
    process::{Command, Stdio},
    thread,
    time::{Duration, Instant},
};

// Match the image used by the local development database.
const IMAGE: &str =
    "postgres:16-alpine@sha256:cf78e76683b9ca8c5733cbbdce6c9262b45b6767934dd0a95e671f9a0fc20685";
const SUITES: &[&str] = &[
    "database_contract",
    "browser_auth_http",
    "oauth_http",
    "runner_session_http",
    "liveness_database",
    "project_deletion_http",
];

fn output(command: &mut Command, label: &str) -> Result<String> {
    let result = command.output().map_err(|e| format!("{label}: {e}"))?;
    if !result.status.success() {
        return Err(format!("{label} failed ({})", result.status));
    }
    String::from_utf8(result.stdout)
        .map(|s| s.trim().to_owned())
        .map_err(|_| format!("Invalid {label} output"))
}

fn check(command: &mut Command, label: &str) -> Result<()> {
    let status = command.status().map_err(|e| format!("{label}: {e}"))?;
    if status.success() {
        Ok(())
    } else {
        Err(format!("{label} failed ({status})"))
    }
}

struct Postgres {
    endpoint: String,
    id: String,
    removed: bool,
}

impl Postgres {
    fn start(password: &str) -> Result<Self> {
        if ["DOCKER_HOST", "DOCKER_CONTEXT"]
            .iter()
            .any(|key| env::var_os(key).is_some_and(|v| !v.is_empty()))
        {
            return Err(
                "Unset DOCKER_HOST and DOCKER_CONTEXT before running local database tests.".into(),
            );
        }
        let endpoint = output(
            Command::new("docker").args([
                "context",
                "inspect",
                "--format",
                "{{.Endpoints.docker.Host}}",
            ]),
            "Docker context lookup",
        )?;
        if !endpoint.starts_with("unix:///") {
            return Err("Local database tests require a Docker Unix socket.".into());
        }
        // Automatic removal and a bounded lifetime also cover interruption of the test driver.
        let id = output(
            Command::new("docker")
                .args([
                    "--host",
                    &endpoint,
                    "run",
                    "--detach",
                    "--rm",
                    "--pull=never",
                    "--tmpfs",
                    "/var/lib/postgresql/data",
                    "--publish",
                    "127.0.0.1::5432",
                    "--env",
                    "POSTGRES_USER=awop_ci",
                    "--env",
                    "POSTGRES_PASSWORD",
                    "--entrypoint",
                    "timeout",
                    IMAGE,
                    "1800",
                    "docker-entrypoint.sh",
                    "postgres",
                ])
                .env("POSTGRES_PASSWORD", password),
            "Start disposable PostgreSQL",
        )?;
        if id.len() != 64 || !id.bytes().all(|b| b.is_ascii_hexdigit()) {
            return Err("Docker returned an invalid container ID.".into());
        }
        Ok(Self {
            endpoint,
            id,
            removed: false,
        })
    }

    fn docker(&self, operation: &str) -> Command {
        let mut command = Command::new("docker");
        command.args(["--host", &self.endpoint, operation, &self.id]);
        command
    }

    fn port(&self) -> Result<u16> {
        let address = output(
            self.docker("port").arg("5432/tcp"),
            "Read disposable PostgreSQL port",
        )?;
        address
            .strip_prefix("127.0.0.1:")
            .and_then(|p| p.parse::<u16>().ok())
            .filter(|p| *p != 0)
            .ok_or_else(|| "Test database port must bind to IPv4 loopback.".into())
    }

    fn wait(&self) -> Result<()> {
        let deadline = Instant::now() + Duration::from_secs(60);
        while Instant::now() < deadline {
            let ready = self
                .docker("exec")
                .args(["pg_isready", "-h", "127.0.0.1", "-U", "awop_ci"])
                .stdout(Stdio::null())
                .stderr(Stdio::null())
                .status()
                .map_err(|e| e.to_string())?;
            if ready.success() {
                return Ok(());
            }
            thread::sleep(Duration::from_millis(250));
        }
        Err("Disposable PostgreSQL did not become ready within 60 seconds.".into())
    }

    fn remove(&mut self) -> Result<()> {
        output(
            Command::new("docker").args([
                "--host",
                &self.endpoint,
                "rm",
                "--force",
                "--volumes",
                &self.id,
            ]),
            "Remove disposable PostgreSQL",
        )?;
        self.removed = true;
        Ok(())
    }
}

impl Drop for Postgres {
    fn drop(&mut self) {
        if !self.removed && self.remove().is_err() {
            eprintln!(
                "Could not confirm cleanup of disposable PostgreSQL container {}.",
                self.id
            );
        }
    }
}

pub(super) fn run(repository: &Path) -> Result<()> {
    let credentials = tempfile::tempdir().map_err(|e| e.to_string())?;
    let migrations = repository.join("prisma/migrations");
    let cargo = || {
        let mut command = Command::new("cargo");
        command
            .current_dir(repository)
            .env_remove("DATABASE_URL")
            .env_remove("TEST_DATABASE_URL")
            .env("CREDENTIALS_DIRECTORY", credentials.path())
            .env("AWOP_DATABASE_URL_CREDENTIAL", "database-url")
            .env("AWOP_TEST_MIGRATIONS", &migrations);
        command
    };
    let tests = || {
        let mut command = cargo();
        command.args(["test", "--locked"]);
        for suite in SUITES {
            command.args(["--test", suite]);
        }
        command
    };
    check(tests().arg("--no-run"), "Compile Rust database tests")?;
    check(
        cargo().args(["build", "--locked", "--bin", "awop-db"]),
        "Build the migration CLI",
    )?;

    let password = URL_SAFE_NO_PAD.encode(setup::random()?);
    let mut pg = Postgres::start(&password)?;
    let port = pg.port()?;
    pg.wait()?;
    for (key, db) in [
        ("database-url", "awop_cp_fixture"),
        ("database-empty", "awop_cp_empty"),
        ("database-failed", "awop_cp_failed"),
    ] {
        check(
            pg.docker("exec").args(["createdb", "-U", "awop_ci", db]),
            "Create test database",
        )?;
        let url = format!("postgresql://awop_ci:{password}@127.0.0.1:{port}/{db}?schema=public\n");
        put(&credentials.path().join(key), &url, 0o600, false).map_err(|e| e.to_string())?;
    }
    check(
        cargo()
            .args(["run", "--locked", "--bin", "awop-db", "--", "apply-local"])
            .arg(migrations.as_os_str()),
        "Apply fixture migrations",
    )?;
    check(
        tests().args(["--", "--ignored", "--test-threads=1"]),
        "Run Rust database tests",
    )?;
    pg.remove()
}
