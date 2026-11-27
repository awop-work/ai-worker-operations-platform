use super::{
    environment::{origin, parse},
    setup::existing,
    *,
};
use chrono::NaiveDateTime;
use std::{
    net::{IpAddr, Ipv4Addr, Ipv6Addr},
    os::unix::process::CommandExt,
    path::PathBuf,
    process::{Command, Stdio},
};
const HTTPS: &str = "https://127.0.0.1:3000";
const GENERIC: &str =
    "HTTPS configuration failed; validate existing local configuration with make local-config.";
const WEB_GENERIC: &str = "Web startup failed. Validate local configuration and installed Next.js with make local-config.";
const FILES: &str = "HTTPS certificate and private key must be readable regular PEM files; restrict key permissions to 600.";

fn web_origin(root: &Path, fallback: &str) -> Result<(PathBuf, PathBuf, String)> {
    let parent = root.parent().ok_or_else(|| fallback.to_string())?;
    let cp = parent.join("awop-control-plane");
    let web = parent.join("awop-web");
    let origins = (|| {
        for (dir, name, label) in [
            (
                root,
                "ai-worker-operations-platform",
                "specification repository",
            ),
            (&cp, "@awop/control-plane", "awop-control-plane"),
            (&web, "@awop/web", "awop-web"),
        ] {
            package(dir, name, label)?;
        }
        let load = |dir: &Path, label: &str| -> Result<Option<String>> {
            Ok(parse(&required(&dir.join(".env.local"), label)?, label)?.remove("APP_BASE_URL"))
        };
        Ok::<_, String>((
            load(&cp, "Control Plane local configuration")?,
            load(&web, "Web local configuration")?,
        ))
    })()
    .map_err(|_| fallback)?;
    let Some(value) = origins.0.filter(|v| Some(v) == origins.1.as_ref()) else {
        return Err(
            "Control Plane and Web APP_BASE_URL must match; run make local-config first.".into(),
        );
    };
    origin(&value, false).map_err(|_| fallback)?;
    Ok((cp, web, value))
}
fn openssl(command: &str, args: &[&str], file: &Path) -> Result<String> {
    let proc = Command::new("openssl")
        .arg(command)
        .args(args)
        .arg("-in")
        .arg(file)
        .env("LC_ALL", "C")
        .stdin(Stdio::null())
        .stderr(Stdio::null())
        .output()
        .map_err(|_| FILES)?;
    if !proc.status.success() {
        return Err(FILES.into());
    }
    String::from_utf8(proc.stdout).map_err(|_| FILES.into())
}
fn certificate(cert: &Path, key: &Path) -> Result<()> {
    for (path, is_key) in [(cert, false), (key, true)] {
        let meta = fs::symlink_metadata(path).map_err(|_| FILES)?;
        if !meta.is_file() || (is_key && meta.mode() & 0o077 != 0) {
            return Err(FILES.into());
        }
    }
    let info = openssl(
        "x509",
        &["-noout", "-dates", "-ext", "subjectAltName"],
        cert,
    )?;
    let date = |prefix: &str| {
        let raw = info
            .lines()
            .find_map(|l| l.strip_prefix(prefix))
            .ok_or(FILES)?;
        NaiveDateTime::parse_from_str(
            &raw.split_whitespace().collect::<Vec<_>>().join(" "),
            "%b %e %H:%M:%S %Y GMT",
        )
        .map(|d| d.and_utc().timestamp())
        .map_err(|_| FILES)
    };
    let public_cert = openssl("x509", &["-noout", "-pubkey"], cert)?;
    let public_key = openssl("pkey", &["-pubout", "-passin", "pass:"], key)?;
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_err(|_| FILES)?
        .as_secs() as i64;
    if now < date("notBefore=")? || now >= date("notAfter=")? {
        return Err("HTTPS certificate is expired or not yet valid.".into());
    }
    let mut dns = false;
    let mut v4 = false;
    let mut v6 = false;
    for item in info
        .lines()
        .skip_while(|line| !line.starts_with("X509v3 Subject Alternative Name:"))
        .skip(1)
        .flat_map(|l| l.split(','))
        .map(str::trim)
    {
        if let Some(name) = item.strip_prefix("DNS:") {
            dns |= name.eq_ignore_ascii_case("localhost");
        }
        if let Some(ip) = item
            .strip_prefix("IP Address:")
            .and_then(|ip| ip.parse::<IpAddr>().ok())
        {
            v4 |= ip == IpAddr::V4(Ipv4Addr::LOCALHOST);
            v6 |= ip == IpAddr::V6(Ipv6Addr::LOCALHOST);
        }
    }
    if !(dns && v4 && v6) {
        return Err(
            "HTTPS certificate SAN must include localhost and both loopback IP addresses.".into(),
        );
    }
    if public_cert != public_key {
        return Err("HTTPS certificate does not match the private key.".into());
    }
    Ok(())
}
pub(super) fn web(root: &Path) -> Result<()> {
    let (_, web, origin) = web_origin(root, WEB_GENERIC)?;
    let config = read(&root.join(".env.https.local"), "HTTPS local configuration")
        .map_err(|_| WEB_GENERIC)?;
    let next = web.join("node_modules/next/dist/bin/next");
    let mut command =
        Command::new(std::env::var_os("npm_node_execpath").unwrap_or_else(|| "node".into()));
    command.arg(&next).args([
        "dev",
        "--webpack",
        "--hostname",
        "127.0.0.1",
        "--port",
        "3000",
    ]);
    if let Some(config) = config {
        let values = parse(&config, "HTTPS local configuration").map_err(|_| WEB_GENERIC)?;
        let absolute = |name: &str| {
            values.get(name).map(Path::new).filter(|p|p.is_absolute()).ok_or("HTTPS local configuration requires absolute certificate and key paths; run make local-https.")
        };
        let cert = absolute("AWOP_HTTPS_CERTIFICATE")?;
        let key = absolute("AWOP_HTTPS_KEY")?;
        if origin != HTTPS {
            return Err(
                "HTTPS settings require matching HTTPS APP_BASE_URL; run make local-https.".into(),
            );
        }
        certificate(cert, key)?;
        command
            .args(["--experimental-https", "--experimental-https-cert"])
            .arg(cert)
            .arg("--experimental-https-key")
            .arg(key);
    } else if origin.starts_with("https:") {
        return Err(
            "HTTPS is not prepared; run make local-https with a valid certificate and private key."
                .into(),
        );
    }
    required(&next, "Installed Next.js development command").map_err(|_| WEB_GENERIC)?;
    command
        .current_dir(web)
        .env_remove("PORT")
        .env_remove("APP_BASE_URL");
    let _ = command.exec();
    Err("Could not start the installed Next.js development command.".into())
}
pub(super) fn configure(root: &Path, args: &[String]) -> Result<()> {
    let (cert, key) = match args {
        [] => {
            let dir = PathBuf::from(std::env::var_os("HOME").ok_or(GENERIC)?)
                .join(".local/share/awop/https");
            (dir.join("localhost.pem"), dir.join("localhost-key.pem"))
        }
        [cert, key] => (root.join(cert), root.join(key)),
        _ => return Err("Usage: local:https [certificate-path key-path]".into()),
    };
    let (cp, web, _) = web_origin(root, GENERIC)?;
    for (dir, label) in [
        (root, "Specification .gitignore"),
        (&cp, "Control Plane .gitignore"),
    ] {
        ignored(dir, ".env*", label).map_err(|_| GENERIC)?;
    }
    if !Command::new("git")
        .args(["check-ignore", "--no-index", "--quiet", "--", ".env.local"])
        .current_dir(&web)
        .stderr(Stdio::null())
        .status()
        .is_ok_and(|s| s.success())
    {
        return Err("Web Git rules must ignore .env.local before HTTPS configuration; verify Git is available.".into());
    }
    let cp_env = required(&cp.join(".env"), "Control Plane configuration").map_err(|_| GENERIC)?;
    let cp_local = required(&cp.join(".env.local"), "Control Plane local configuration")
        .map_err(|_| GENERIC)?;
    let pg = read(
        &root.join(".env.postgres.local"),
        "PostgreSQL local configuration",
    )
    .map_err(|_| GENERIC)?;
    existing(
        &cp,
        &cp_env,
        &cp_local,
        pg.as_deref(),
        false,
        &mut Vec::new(),
    )
    .map_err(|_| GENERIC)?;
    for p in [&cert, &key] {
        if p.to_str()
            .ok_or(GENERIC)?
            .contains(['\r', '\n', '\0', '\'', '"', '$'])
        {
            return Err("HTTPS paths contain unsupported configuration characters.".into());
        }
    }
    certificate(&cert, &key)?;
    let mut updates = Vec::new();
    let re = regex::Regex::new(r"(?m)^[ \t]*APP_BASE_URL[ \t]*=[^\r\n]*").unwrap();
    for path in [cp.join(".env.local"), web.join(".env.local")] {
        let raw = required(&path, "Local configuration").map_err(|_| GENERIC)?;
        if !parse(&raw, "Local configuration")
            .map_err(|_| GENERIC)?
            .contains_key("APP_BASE_URL")
        {
            return Err("Local configuration must define APP_BASE_URL.".into());
        }
        let next = re
            .replace(&raw, format!("APP_BASE_URL={HTTPS}"))
            .into_owned();
        let mode = fs::symlink_metadata(&path).map_err(|_| GENERIC)?.mode() & 0o777;
        updates.push(Update::new(path, Some(raw), next, mode));
    }
    let path = root.join(".env.https.local");
    let old = read(&path, "HTTPS local configuration").map_err(|_| GENERIC)?;
    let mode = status(&path, "HTTPS local configuration")
        .map_err(|_| GENERIC)?
        .map_or(0o600, |s| s.mode() & 0o777);
    updates.push(Update::new(
        path,
        old,
        format!(
            "AWOP_HTTPS_CERTIFICATE=\"{}\"\nAWOP_HTTPS_KEY=\"{}\"\n",
            cert.display(),
            key.display()
        ),
        mode,
    ));
    apply(&updates)?;
    println!("Local HTTPS configured. Start with make dev.");
    Ok(())
}
