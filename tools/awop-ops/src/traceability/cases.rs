use super::*;
use chrono::DateTime;
const CONTRACT: [&str; 7] = [
    "Execution Entry",
    "Pass Criteria",
    "Test Data",
    "Preconditions",
    "Cleanup",
    "Retest Scope",
    "Failure Impact",
];
static FORBIDDEN: LazyLock<Regex> = LazyLock::new(|| {
    re(
        r"(?i)-----BEGIN [^-]+ PRIVATE KEY-----|\b(?:secret|credential|token)\s*[:=]|\b(?:raw|unprocessed|full|complete)\s+(?:log|session|diff)\b|(?:完全|未加工)\s*(?:diff|差分|log|ログ|session)|\b(?:ghp_|github_pat_|xox[baprs]-|sk-[A-Za-z0-9])",
    )
});
static PATHS: LazyLock<Regex> = LazyLock::new(|| re(r"(?:^|[\s(])(?:/|[A-Za-z]:[\\/])"));
static CLEAN: LazyLock<Regex> = LazyLock::new(|| {
    re(
        r"(?i)CLEANUP_PASS|cleanup\s+(?:complete|completed|success|successful)|cleanup.*(?:成功|完了)|残存なし",
    )
});
static TC: LazyLock<Regex> = LazyLock::new(|| re(r"\bTC-12-01-(AC-[0-9]{2}|20-1)-[0-9]{2}\b"));
static QUOTED: LazyLock<Regex> = LazyLock::new(|| re(r"`([^`]+)`"));
pub(super) fn relative(s: &str) -> bool {
    !s.is_empty()
        && !s.starts_with('/')
        && !s.contains('\0')
        && !s.split(['\\', '/']).any(|x| x == "..")
        && !(s.len() >= 3
            && s.as_bytes()[0].is_ascii_alphabetic()
            && &s.as_bytes()[1..2] == b":"
            && matches!(s.as_bytes()[2], b'/' | b'\\'))
}
pub(super) fn combination(state: &str, decision: &str) -> Vec<String> {
    let mut e = Vec::new();
    if !matches!(state, "PLANNED" | "PARTIAL" | "EXECUTED") {
        e.push(format!("invalid Evidence State {}", display(state)));
    }
    if !matches!(decision, "NOT_ACCEPTED" | "ACCEPTED") {
        e.push(format!("invalid Decision {}", display(decision)));
    }
    if decision == "ACCEPTED" && state != "EXECUTED" {
        e.push("ACCEPTED requires EXECUTED Evidence".into());
    }
    if state != "EXECUTED" && decision != "NOT_ACCEPTED" {
        e.push("pending Evidence must remain NOT_ACCEPTED".into());
    }
    e
}
pub(super) fn evidence(root: &Path, s: &str) -> Vec<String> {
    if s.is_empty() || s == "-" {
        return vec!["EXECUTED requires a Repository-relative Evidence path".into()];
    }
    let mut paths: Vec<_> = QUOTED
        .captures_iter(s)
        .filter_map(|c| c.get(1))
        .map(|v| v.as_str().trim())
        .filter(|p| !p.is_empty())
        .collect();
    if paths.is_empty() {
        paths = s
            .split(|c: char| c.is_whitespace() || matches!(c, ',' | '、' | '，'))
            .filter(|p| !p.is_empty())
            .collect();
    }
    if paths.is_empty() {
        return vec![
            "EXECUTED requires a backtick-enclosed Repository-relative Evidence path".into(),
        ];
    }
    let mut err = Vec::new();
    for p in paths {
        if !relative(p) {
            err.push(format!("Evidence path is not Repository-relative: {p}"));
        } else if !root.join(p).exists() {
            err.push(format!("Evidence path does not exist: {p}"));
        }
    }
    err
}
fn placeholder(v: &str) -> bool {
    matches!(v.to_ascii_uppercase().as_str(), "-" | "TBD" | "RC-TBD")
}
pub(super) fn display(s: &str) -> &str {
    if s.is_empty() { "(empty)" } else { s }
}
pub(super) struct Case<'a> {
    pub target: &'a str,
    pub requirement: &'a str,
    pub ids: Vec<&'a str>,
    pub tickets: Vec<&'a str>,
    cols: Vec<&'a str>,
}
impl<'a> Case<'a> {
    pub fn new(mut cols: Vec<&'a str>) -> Self {
        cols.resize(17, "");
        let (target, requirement) = target_req(cols[1]);
        let ids = TC.find_iter(cols[0]).map(|m| m.as_str()).collect();
        let tickets = super::ids(cols[2]);
        Self {
            target,
            requirement,
            ids,
            tickets,
            cols,
        }
    }
    pub fn title(&self) -> &str {
        self.ids
            .first()
            .copied()
            .unwrap_or(if self.target.is_empty() {
                "(unnamed Test Case)"
            } else {
                self.target
            })
    }
    pub fn entry(&self) -> &str {
        self.cols[4]
    }
    pub fn candidate(&self) -> &str {
        self.cols[12]
    }
    pub fn passed(&self) -> bool {
        self.cols[11] == "PASS" && self.cols[15] == "EXECUTED" && !placeholder(self.candidate())
    }
    pub fn validate(&self, root: &Path) -> Vec<String> {
        let c = &self.cols;
        let class = c[3];
        let result = c[11];
        let candidate = c[12];
        let at = c[13];
        let path = c[14];
        let state = c[15];
        let decision = c[16];
        let mut e = Vec::new();
        if !matches!(class, "AUTOMATED" | "REAL_MACOS" | "MANUAL") {
            e.push(format!("invalid Execution Class {}", display(class)));
        }
        if !matches!(result, "PASS" | "FAIL" | "ERROR" | "NOT_RUN") {
            e.push(format!("invalid Result {}", display(result)));
        }
        for (i, label) in CONTRACT.iter().enumerate() {
            if c[4 + i].is_empty() || placeholder(c[4 + i]) {
                e.push(format!("{label} must contain a concrete contract value"));
            }
        }
        if !re(r"\b(?:TARGET_BLOCKED|DOWNSTREAM_BLOCKED|RELEASE_BLOCKED)\b").is_match(c[10]) {
            e.push("Failure Impact must declare TARGET_BLOCKED, DOWNSTREAM_BLOCKED, or RELEASE_BLOCKED".into());
        }
        let entry = format!("{} {}", c[4], c[7]);
        match class {
            "AUTOMATED" if !re("(?i)test|checker|compiled|自動").is_match(&entry) => {
                e.push("AUTOMATED requires a compiled Test or Checker execution entry".into())
            }
            "REAL_MACOS"
                if !re("(?i)macOS|darwin").is_match(&entry)
                    || !re("(?i)approved|承認済み|承認").is_match(&entry) =>
            {
                e.push("REAL_MACOS requires an approved macOS or darwin environment".into())
            }
            "MANUAL" if !re("(?i)manual|procedure|手順|確認者|reviewer").is_match(&entry) => {
                e.push("MANUAL requires a Procedure or reviewer confirmation entry".into())
            }
            _ => (),
        }
        for (label, value) in CONTRACT
            .iter()
            .copied()
            .zip(c[4..=10].iter().copied())
            .chain([("Evidence Path", path)])
        {
            if PATHS.is_match(value) {
                e.push(format!("{label} must not contain an absolute path"));
            }
            if value.encode_utf16().count() > 4096 {
                e.push(format!("{label} must remain structured and concise"));
            }
            if FORBIDDEN.is_match(value) {
                e.push(format!(
                    "{label} contains forbidden unsanitized Evidence content"
                ));
            }
        }
        match result {
            "NOT_RUN" => {
                if state != "PLANNED" {
                    e.push("NOT_RUN requires PLANNED Evidence State".into());
                }
                if [candidate, at, path] != ["-"; 3] {
                    e.push("NOT_RUN requires Release Candidate, Executed At, and Evidence Path to be '-'".into());
                }
                if decision != "NOT_ACCEPTED" {
                    e.push("NOT_RUN requires NOT_ACCEPTED Decision".into());
                }
                if CLEAN.is_match(c[8]) {
                    e.push("NOT_RUN cannot claim successful Cleanup".into());
                }
            }
            "PASS" => {
                if state != "EXECUTED" {
                    e.push("PASS requires EXECUTED Evidence State".into());
                }
                if !CLEAN.is_match(c[8]) {
                    e.push("PASS requires explicit successful Cleanup".into());
                }
            }
            "FAIL" | "ERROR" => {
                if state == "PLANNED" {
                    e.push(format!(
                        "{result} requires an attempted PARTIAL or EXECUTED Evidence State"
                    ));
                }
                if decision == "ACCEPTED" {
                    e.push(format!("{result} requires NOT_ACCEPTED Decision"));
                }
            }
            _ => (),
        }
        e.extend(combination(state, decision));
        for (name, v) in [
            ("Release Candidate", candidate),
            ("Executed At (UTC)", at),
            ("Evidence Path", path),
        ] {
            if v.is_empty() {
                e.push(format!("{name} field is empty"));
            }
        }
        if matches!(state, "PARTIAL" | "EXECUTED") {
            if placeholder(candidate) {
                e.push(format!("{state} requires a Release Candidate"));
            }
            if !re(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$").is_match(at)
                || DateTime::parse_from_rfc3339(at).is_err()
            {
                e.push(format!(
                    "{state} requires an RFC3339 UTC Executed At timestamp"
                ));
            }
        }
        if state == "PLANNED" {
            for (name, v) in [
                ("Release Candidate", candidate),
                ("Executed At (UTC)", at),
                ("Evidence Path", path),
            ] {
                if v != "-" {
                    e.push(format!("PLANNED requires {name} to be '-'"));
                }
            }
        } else if state == "PARTIAL" && path != "-" && !path.is_empty() && placeholder(path) {
            e.push(
                "PARTIAL Evidence Path must be '-' or a Repository-relative Evidence path".into(),
            );
        } else if state == "EXECUTED" || (!path.is_empty() && !placeholder(path)) {
            e.extend(evidence(root, path));
        }
        e
    }
}
pub(super) fn canonical() -> Vec<String> {
    let mut ids = vec!["TC-12-01-AC-01-01".into(), "TC-12-01-AC-01-02".into()];
    ids.extend((2..=22).map(|i| format!("TC-12-01-AC-{i:02}-01")));
    ids.push("TC-12-01-20-1-01".into());
    ids
}
pub(super) fn embedded(id: &str) -> &str {
    let target = id
        .strip_prefix("TC-12-01-")
        .and_then(|s| s.rsplit_once('-'))
        .map_or("", |(s, _)| s);
    if target == "20-1" { "20.1" } else { target }
}
pub(super) fn target_req(s: &str) -> (&str, &str) {
    static REQ: LazyLock<Regex> = LazyLock::new(|| re(r"REQ-[0-9]{2}-[0-9]{2}(?:-[0-9]{2})?"));
    (
        s.split('/').next().unwrap_or("").trim(),
        REQ.find(s).map_or("", |m| m.as_str()),
    )
}
