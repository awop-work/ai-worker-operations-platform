use super::{Env, Result};
use regex::Regex;
use std::{collections::BTreeSet, sync::LazyLock};
use url::Url;

static NAME: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"^[A-Za-z_][A-Za-z0-9_]*$").unwrap());
static VARIABLE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"\$\{([A-Za-z_][A-Za-z0-9_]*)\}|\$([A-Za-z_][A-Za-z0-9_]*)").unwrap()
});
pub static PLACEHOLDER: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?:^|[^A-Za-z0-9])(?:DB_USER|DB_PASSWORD|DB_NAME(?:_TEST)?|CREDENTIAL_ID(?:_[A-Z0-9_]+)?|SYSTEMD_UNIT_NAME|BASE64_KEY|CHANGE_ME|REPLACE_ME|YOUR_[A-Z0-9_]*)(?:$|[^A-Za-z0-9])").unwrap()
});

pub fn parse(contents: &str, label: &str) -> Result<Env> {
    let mut entries = Env::new();
    for (i, line) in contents.lines().enumerate() {
        let line = line.trim();
        if line.is_empty() || line.starts_with('#') {
            continue;
        }
        let Some((key, raw)) = line.split_once('=').filter(|(k, _)| !k.is_empty()) else {
            return Err(format!("{label} has an invalid entry on line {}.", i + 1));
        };
        let key = key.trim();
        if !NAME.is_match(key) {
            return Err(format!(
                "{label} has an invalid variable name on line {}.",
                i + 1
            ));
        }
        if entries.contains_key(key) {
            return Err(format!("{label} has a duplicate {key} entry."));
        }
        let mut value = raw.trim();
        if value.starts_with(['\'', '"']) {
            let quote = &value[..1];
            if !value.ends_with(quote) {
                return Err(format!("{label} has an unterminated value for {key}."));
            }
            value = value.get(1..value.len() - 1).unwrap_or("");
        }
        if value.bytes().any(|c| c < 32 || c == 127) {
            return Err(format!("{label} has an invalid value for {key}."));
        }
        entries.insert(key.into(), value.into());
    }
    Ok(entries)
}
pub fn get<'a>(environment: &'a Env, name: &str, label: &str) -> Result<&'a str> {
    environment
        .get(name)
        .filter(|v| !v.is_empty() && v.trim() == v.as_str())
        .map(String::as_str)
        .ok_or_else(|| format!("{label} must define {name}."))
}
pub fn expand(value: &str, env: &Env, label: &str, path: &mut BTreeSet<String>) -> Result<String> {
    let mut output = String::new();
    let mut last = 0;
    for capture in VARIABLE.captures_iter(value) {
        let full = capture.get(0).unwrap();
        let name = capture.get(1).or(capture.get(2)).unwrap().as_str();
        let nested = env
            .get(name)
            .ok_or_else(|| format!("{label} references undefined {name}."))?;
        if !path.insert(name.into()) {
            return Err(format!(
                "{label} contains a recursive environment reference."
            ));
        }
        output.push_str(&value[last..full.start()]);
        output.push_str(&expand(nested, env, label, path)?);
        path.remove(name);
        last = full.end();
    }
    output.push_str(&value[last..]);
    Ok(output)
}
pub fn loopback(host: Option<&str>) -> bool {
    matches!(host, Some("localhost" | "127.0.0.1" | "[::1]"))
}
pub fn origin(value: &str, runner: bool) -> Result<()> {
    let invalid = if runner {
        "awop-runner/.env.runner.local must contain a valid CONTROL_SERVER_URL."
    } else {
        "APP_BASE_URL must be a valid local HTTP or HTTPS origin."
    };
    let mismatch = if runner {
        "awop-runner/.env.runner.local CONTROL_SERVER_URL must use local Control Plane port 3001."
    } else {
        "APP_BASE_URL must use local HTTP or HTTPS port 3000."
    };
    let url = Url::parse(value).map_err(|_| invalid)?;
    if !loopback(url.host_str())
        || !matches!(url.scheme(), "http" | "https")
        || (runner && url.scheme() != "http")
        || (!runner && (!url.username().is_empty() || url.password().is_some()))
        || url.port() != Some(if runner { 3001 } else { 3000 })
        || url.path() != "/"
        || url.query().is_some_and(|v| !v.is_empty())
        || url.fragment().is_some_and(|v| !v.is_empty())
    {
        return Err(mismatch.into());
    }
    Ok(())
}
