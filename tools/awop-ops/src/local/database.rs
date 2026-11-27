use super::{
    Env, Result,
    environment::{PLACEHOLDER, expand, get, loopback, parse},
};
use percent_encoding::percent_decode_str;
use std::collections::BTreeSet;
use url::Url;

pub struct Connections {
    pub development: String,
    pub test: String,
    pub username: String,
    pub password: String,
    pub port: String,
}
struct Target {
    host: String,
    port: String,
    user: String,
    pass: String,
}

fn decode(s: &str, label: &str) -> Result<String> {
    let bad = || format!("{label} must contain valid URL-encoded connection fields.");
    for (i, byte) in s.bytes().enumerate() {
        if byte == b'%'
            && !s
                .as_bytes()
                .get(i + 1..i + 3)
                .is_some_and(|pair| pair.iter().all(u8::is_ascii_hexdigit))
        {
            return Err(bad());
        }
    }
    percent_decode_str(s)
        .decode_utf8()
        .map(|s| s.into_owned())
        .map_err(|_| bad())
}
fn target(value: &str, db: &str, label: &str) -> Result<Target> {
    let url =
        Url::parse(value).map_err(|_| format!("{label} must contain a valid PostgreSQL URL."))?;
    let name = decode(url.path().strip_prefix('/').unwrap_or(url.path()), label)?;
    let user = decode(url.username(), label)?;
    let pass = decode(url.password().unwrap_or_default(), label)?;
    if !matches!(url.scheme(), "postgres" | "postgresql")
        || !loopback(url.host_str())
        || name != db
        || user.is_empty()
        || pass.is_empty()
        || PLACEHOLDER.is_match(&user)
        || PLACEHOLDER.is_match(&pass)
    {
        return Err(format!("{label} must point to local database {db}."));
    }
    Ok(Target {
        host: url.host_str().unwrap().into(),
        port: url.port().unwrap_or(5432).to_string(),
        user,
        pass,
    })
}
impl Connections {
    pub fn from_env(env: &Env, label: &str) -> Result<Self> {
        let read = |key: &str, db: &str| {
            let field = format!("{label} {key}");
            let value = expand(get(env, key, label)?, env, &field, &mut BTreeSet::new())?;
            let parsed = target(&value, db, &field)?;
            Ok::<_, String>((value, parsed))
        };
        let (development, d) = read("DATABASE_URL", "awop_dev")?;
        let (test, t) = read("TEST_DATABASE_URL", "awop_test")?;
        if (d.host, d.port.as_str(), d.user.as_str(), d.pass.as_str())
            != (t.host, t.port.as_str(), t.user.as_str(), t.pass.as_str())
        {
            return Err("DATABASE_URL and TEST_DATABASE_URL must use separate local databases with the same local connection settings.".into());
        }
        Ok(Self {
            development,
            test,
            username: d.user,
            password: d.pass,
            port: d.port,
        })
    }
    pub fn from_postgres(contents: &str) -> Result<Self> {
        let label = ".env.postgres.local";
        let env = parse(contents, label)?;
        let user = get(&env, "AWOP_POSTGRES_USER", label)?;
        let password = get(&env, "AWOP_POSTGRES_PASSWORD", label)?;
        let settings = Self::from_env(&env, label)?;
        let port = env
            .get("AWOP_POSTGRES_HOST_PORT")
            .map(String::as_str)
            .unwrap_or("5432");
        if !(1..=5).contains(&port.len()) || !port.bytes().all(|b| b.is_ascii_digit()) {
            return Err(format!(
                "{label} AWOP_POSTGRES_HOST_PORT must be a valid port."
            ));
        }
        if port != settings.port
            || port == "0"
            || user != settings.username
            || password != settings.password
        {
            return Err(format!(
                "{label} settings do not match the local PostgreSQL URLs."
            ));
        }
        for key in ["AWOP_POSTGRES_CONTAINER_NAME", "AWOP_POSTGRES_VOLUME_NAME"] {
            if let Some(name) = env.get(key)
                && (!(1..=63).contains(&name.len())
                    || !name.as_bytes()[0].is_ascii_alphanumeric()
                    || !name
                        .bytes()
                        .all(|c| c.is_ascii_alphanumeric() || matches!(c, b'_' | b'.' | b'-')))
            {
                return Err(format!("{label} {key} is invalid."));
            }
        }
        Ok(settings)
    }
    pub fn fresh() -> Result<Self> {
        let password = super::setup::random()?
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect::<String>();
        let base = format!("postgresql://awop_local:{password}@127.0.0.1:5432");
        Ok(Self {
            development: format!("{base}/awop_dev?schema=public"),
            test: format!("{base}/awop_test?schema=public"),
            username: "awop_local".into(),
            password,
            port: "5432".into(),
        })
    }
    pub fn serialize(&self) -> String {
        format!(
            "AWOP_POSTGRES_USER={}\nAWOP_POSTGRES_PASSWORD={}\nAWOP_POSTGRES_CONTAINER_NAME=awop-local-postgres\nAWOP_POSTGRES_HOST_PORT={}\nAWOP_POSTGRES_VOLUME_NAME=awop-local-postgres-data\nDATABASE_URL={}\nTEST_DATABASE_URL={}\n",
            self.username, self.password, self.port, self.development, self.test
        )
    }
}
