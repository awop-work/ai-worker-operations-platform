mod cases;
mod dependency;
mod effort;
mod mapping;
mod open;
mod registry;
use regex::Regex;
use std::{
    collections::{BTreeMap, BTreeSet},
    fs,
    path::{Path, PathBuf},
    sync::LazyLock,
};
type Result<T> = std::result::Result<T, String>;
const AREA: &str = "implementation-tasks/13-decisions/";
const TICKET: &str = r"AWOP-[0-9]{2}-[0-9]{2}(?:-[A-Z0-9]+)*";
static IDS: LazyLock<Regex> = LazyLock::new(|| re(TICKET));
static HEADING: LazyLock<Regex> = LazyLock::new(|| re(&format!(r"(?m)^#\s+({TICKET})(?:\s|:|$)")));
static FILE_ID: LazyLock<Regex> = LazyLock::new(|| re(&format!(r"^({TICKET})(?:-|\.md$)")));
fn re(pattern: &str) -> Regex {
    Regex::new(pattern).expect("valid static regular expression")
}
fn read(root: &Path, path: &str) -> Result<String> {
    fs::read_to_string(root.join(path)).map_err(|_| format!("Could not read {path}."))
}
fn cells(s: &str) -> Vec<&str> {
    let mut parts = s.split('|');
    parts.next();
    parts.next_back();
    parts.map(str::trim).collect()
}
fn series(prefix: &str, count: usize) -> Vec<String> {
    (1..=count).map(|n| format!("{prefix}-{n:02}")).collect()
}
fn ids(s: &str) -> Vec<&str> {
    IDS.find_iter(s).map(|m| m.as_str()).collect()
}
fn files(dir: &Path) -> Result<Vec<PathBuf>> {
    let mut paths = Vec::new();
    for e in fs::read_dir(dir).map_err(|_| "Could not list registry directory.")? {
        paths.push(e.map_err(|_| "Could not inspect registry entry.")?.path());
    }
    paths.sort();
    Ok(paths)
}
struct Ticket {
    id: String,
    path: PathBuf,
    body: String,
}
fn tickets(root: &Path) -> Result<Vec<Ticket>> {
    let mut out = Vec::new();
    for area in files(&root.join("implementation-tasks"))? {
        if !area.symlink_metadata().is_ok_and(|m| m.is_dir()) {
            continue;
        }
        let dir = area.join("tickets");
        if !dir.exists() {
            continue;
        }
        for file in files(&dir)? {
            if !file.symlink_metadata().is_ok_and(|m| m.is_file())
                || file.extension().and_then(|e| e.to_str()) != Some("md")
            {
                continue;
            }
            let body = fs::read_to_string(&file).map_err(|_| "Could not read ticket.")?;
            let id = HEADING
                .captures(&body)
                .or_else(|| FILE_ID.captures(file.file_name()?.to_str()?))
                .map(|m| m[1].to_owned());
            if let Some(id) = id {
                out.push(Ticket {
                    id,
                    path: file.strip_prefix(root).unwrap().into(),
                    body,
                });
            }
        }
    }
    Ok(out)
}
fn norm(s: &str) -> String {
    s.replace('`', "")
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}
fn groups(ts: &[Ticket]) -> BTreeMap<&str, usize> {
    let mut counts = BTreeMap::new();
    for t in ts {
        *counts.entry(t.id.as_str()).or_insert(0) += 1;
    }
    counts
}
fn ranges(s: &str) -> BTreeSet<String> {
    static RANGE: LazyLock<Regex> =
        LazyLock::new(|| re(r"AC-([0-9]{2})(?:\s*(?:〜|～|~|–|—|-)\s*AC-([0-9]{2}))?"));
    let mut out = BTreeSet::new();
    for m in RANGE.captures_iter(s) {
        let a = m[1].parse::<usize>().unwrap();
        let b = m.get(2).map_or(a, |v| v.as_str().parse().unwrap());
        out.extend((a..=b).map(|n| format!("AC-{n:02}")));
    }
    out
}
pub fn run(cmd: &str) -> Result<()> {
    let cwd = std::env::current_dir().map_err(|_| "unable to determine the repository root")?;
    let root = cwd
        .ancestors()
        .find(|p| p.join("package.json").is_file() && p.join("requirements").is_dir())
        .ok_or("unable to determine the repository root")?;
    let list = tickets(root)?;
    match cmd {
        "check-traceability" => registry::run(root, &list),
        "check-decision-mapping" => mapping::run(root, &list),
        "check-open-decisions" => open::run(root, &list),
        _ => unreachable!(),
    }
}
