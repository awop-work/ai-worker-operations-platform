use super::{cases, effort, *};
use cases::{Case, display};

static MARKER: LazyLock<Regex> =
    LazyLock::new(|| re(r"awop-requirement-id:\s*(REQ-[0-9]{2}-[0-9]{2}(?:-[0-9]{2})?)"));
static MASTER: LazyLock<Regex> =
    LazyLock::new(|| re(r"^\|\s*(?:AC-[0-9]{2}|20\.1|SECTION\s+REQ-[0-9]{2}-[0-9]{2})\s*/"));
static DECISION: LazyLock<Regex> = LazyLock::new(|| re(r"[ABC]-[0-9]{2}"));

fn duplicates<'a>(
    values: impl IntoIterator<Item = &'a str>,
    label: &str,
    errors: &mut Vec<String>,
) {
    let mut counts = BTreeMap::new();
    for value in values {
        *counts.entry(value).or_insert(0) += 1;
    }
    for (value, count) in counts {
        if count > 1 {
            errors.push(format!("{label} {value} appears {count} times"));
        }
    }
}
fn requirements<'a>(root: &Path, trace: &'a str, errors: &mut Vec<String>) -> Result<Vec<&'a str>> {
    let mut documents = BTreeMap::new();
    let mut source_ids = Vec::new();
    for path in files(&root.join("requirements"))? {
        if path.extension().is_none_or(|e| e != "md")
            || !path.symlink_metadata().is_ok_and(|m| m.is_file())
        {
            continue;
        }
        let body = fs::read_to_string(&path).map_err(|_| "Could not read requirements")?;
        let markers: Vec<String> = MARKER
            .captures_iter(&body)
            .map(|m| m[1].to_owned())
            .collect();
        source_ids.extend(markers.iter().cloned());
        documents.insert(path, markers);
    }
    duplicates(
        source_ids.iter().map(String::as_str),
        "Requirement ID",
        errors,
    );
    let source_set: BTreeSet<_> = source_ids.iter().map(String::as_str).collect();
    let mut registry = Vec::new();
    for row in trace.lines().map(cells) {
        let Some(cell) = row.first().filter(|c| c.starts_with("REQ-")) else {
            continue;
        };
        let id = cases::target_req(cell).1;
        if id.is_empty() {
            continue;
        }
        registry.push(id);
        if !source_set.contains(id) {
            errors.push(format!(
                "{id}: Registry entry has no requirement heading comment"
            ));
        }
        let source = row
            .get(1)
            .and_then(|c| c.split_once('`'))
            .and_then(|(_, s)| s.split_once('`'))
            .map_or("", |(s, _)| s);
        if !cases::relative(source) {
            errors.push(format!(
                "{id}: Source must be Repository-relative: {}",
                display(source)
            ));
            continue;
        }
        let path = root.join(source);
        if !documents.contains_key(&path) {
            if !path
                .canonicalize()
                .is_ok_and(|p| p.starts_with(root) && p.is_file())
            {
                errors.push(format!("{id}: missing requirement source {source}"));
                continue;
            }
            let body = read(root, source)?;
            documents.insert(
                path.clone(),
                MARKER
                    .captures_iter(&body)
                    .map(|m| m[1].to_owned())
                    .collect(),
            );
        }
        if !documents[&path].iter().any(|v| v == id) {
            errors.push(format!(
                "{id}: source {source} is missing its requirement ID comment"
            ));
        }
    }
    duplicates(registry.iter().copied(), "Registry Requirement ID", errors);
    for id in source_set {
        if !registry.contains(&id) {
            errors.push(format!(
                "{id}: missing from Traceability Requirement Registry"
            ));
        }
    }
    Ok(registry)
}
struct Coverage<'a> {
    target: &'a str,
    requirement: &'a str,
    decisions: &'a str,
    implementation: Vec<&'a str>,
    tests: Vec<&'a str>,
    state: &'a str,
    evidence: &'a str,
    decision: &'a str,
}
impl<'a> Coverage<'a> {
    fn parse(line: &'a str) -> Self {
        let mut cols = cells(line);
        cols.resize(8, "");
        let (target, requirement) = cases::target_req(cols[0]);
        Self {
            target,
            requirement,
            decisions: cols[1],
            implementation: ids(cols[2]),
            tests: ids(cols[3]),
            state: cols[5],
            evidence: cols[6],
            decision: cols[7],
        }
    }
    fn check(&self, root: &Path, label: &str, known: &BTreeSet<&str>, errors: &mut Vec<String>) {
        if self.implementation.is_empty() {
            errors.push(format!("{label}: implementation coverage is empty"));
        }
        if self.tests.is_empty() {
            errors.push(format!("{label}: Test coverage is empty"));
        }
        for id in self.implementation.iter().chain(&self.tests) {
            if !known.contains(id) {
                errors.push(format!("{label}: missing Ticket {id}"));
            }
        }
        let mut issues = cases::combination(self.state, self.decision);
        if self.state == "EXECUTED" {
            issues.extend(cases::evidence(root, self.evidence));
        }
        errors.extend(issues.into_iter().map(|e| format!("{label}: {e}")));
    }
}
fn expected_requirement(target: &str) -> String {
    format!("REQ-12-20-{}", target.strip_prefix("AC-").unwrap_or("23"))
}
fn validate_cases(
    root: &Path,
    cases: &[Case],
    targets: &[String],
    rows: &[Coverage],
    known: &BTreeSet<&str>,
    errors: &mut Vec<String>,
) {
    let canonical = cases::canonical();
    let ids: Vec<_> = cases.iter().flat_map(|c| c.ids.iter().copied()).collect();
    if cases.is_empty() {
        errors.push("AWOP-12-01 Test Case Registry must contain at least one row".into());
    }
    if cases.len() != canonical.len() {
        errors.push(format!(
            "AWOP-12-01 Test Case Registry must contain {} canonical rows; found {}",
            canonical.len(),
            cases.len()
        ));
    }
    duplicates(ids.iter().copied(), "Test Case ID", errors);
    for id in &canonical {
        if !ids.contains(&id.as_str()) {
            errors.push(format!("{id}: missing canonical Test Case ID"));
        }
    }
    for id in ids {
        if !canonical.iter().any(|c| c == id) {
            errors.push(format!("{id}: unexpected canonical Test Case ID"));
        }
    }
    duplicates(cases.iter().map(Case::entry), "Execution Entry", errors);
    for c in cases {
        let label = c.title();
        if c.ids.len() != 1 {
            errors.push(format!(
                "{label}: exactly one canonical Test Case ID is required"
            ));
        }
        for id in &c.ids {
            let target = cases::embedded(id);
            if target != c.target {
                errors.push(format!(
                    "{label}: Test Case ID target {target} does not match {}",
                    display(c.target)
                ));
            }
        }
        let target_known = targets.iter().any(|v| v == c.target);
        if !target_known {
            errors.push(format!(
                "{label}: unexpected Test Case target {}",
                display(c.target)
            ));
        } else if expected_requirement(c.target) != c.requirement {
            errors.push(format!(
                "{label}: expected {}, found {}",
                expected_requirement(c.target),
                display(c.requirement)
            ));
        }
        if c.tickets.is_empty() {
            errors.push(format!("{label}: Test / coverage entry is empty"));
        }
        let master: Vec<_> = rows.iter().filter(|r| r.target == c.target).collect();
        if target_known && master.is_empty() {
            errors.push(format!(
                "{label}: missing Master Traceability coverage for {}",
                c.target
            ));
        }
        for id in &c.tickets {
            if !known.contains(id) {
                errors.push(format!("{label}: missing Test Ticket {id}"));
            }
            if !master.is_empty() && !master.iter().any(|r| r.tests.contains(id)) {
                errors.push(format!("{label}: Test Ticket {id} is not included in Master Traceability coverage for {}",c.target));
            }
        }
        errors.extend(
            c.validate(root)
                .into_iter()
                .map(|e| format!("{label}: {e}")),
        );
    }
    for target in targets {
        if !cases.iter().any(|c| c.target == target) {
            errors.push(format!("{target}: missing Test Case Registry coverage"));
        }
    }
}
fn coverage(
    root: &Path,
    trace: &str,
    registry: &[&str],
    known: &BTreeSet<&str>,
    errors: &mut Vec<String>,
) -> Result<usize> {
    let targets: Vec<_> = series("AC", 22)
        .into_iter()
        .chain(["20.1".into()])
        .collect();
    let rows: Vec<_> = trace
        .lines()
        .filter(|s| MASTER.is_match(s))
        .map(Coverage::parse)
        .collect();
    let cases: Vec<_> = trace
        .lines()
        .filter(|s| {
            s.strip_prefix('|')
                .is_some_and(|v| v.trim_start().trim_start_matches('`').starts_with("TC-"))
        })
        .map(|s| Case::new(cells(s)))
        .collect();
    let ac: Vec<_> = rows
        .iter()
        .filter(|r| targets.iter().any(|t| t == r.target))
        .collect();
    if ac.len() != targets.len() {
        errors.push(format!(
            "Traceability AC rows must contain {} entries; found {}",
            targets.len(),
            ac.len()
        ));
    }
    duplicates(ac.iter().map(|r| r.target), "Traceability target", errors);
    let source = read(root, "requirements/12-acceptance-scenarios.md")?;
    for target in &targets {
        if !ac.iter().any(|r| r.target == target) {
            errors.push(format!("{target}: missing from Traceability table"));
        }
        if !source.contains(&format!("### {target}")) {
            errors.push(format!("{target}: missing acceptance source heading"));
        }
    }
    let canonical = cases::canonical();
    let mut seen = BTreeSet::new();
    for r in &ac {
        if r.requirement != expected_requirement(r.target) {
            errors.push(format!(
                "{}: expected {}, found {}",
                r.target,
                expected_requirement(r.target),
                display(r.requirement)
            ));
        }
        r.check(root, r.target, known, errors);
        seen.extend(DECISION.find_iter(r.decisions).map(|m| m.as_str()));
        if r.decision == "ACCEPTED" {
            let entries: Vec<_> = cases.iter().filter(|c| c.target == r.target).collect();
            let expected = canonical
                .iter()
                .filter(|id| cases::embedded(id) == r.target)
                .count();
            if entries.len() != expected
                || entries.is_empty()
                || !entries.iter().all(|c| {
                    c.passed()
                        && c.candidate() == entries[0].candidate()
                        && c.validate(root).is_empty()
                })
            {
                errors.push(format!("{}: ACCEPTED requires all canonical Test Case Registry entries to be PASS and EXECUTED for one Release Candidate",r.target));
            }
        }
    }
    for (prefix, count) in [("A", 24), ("B", 8), ("C", 8)] {
        for id in series(prefix, count) {
            if !seen.contains(id.as_str()) {
                errors.push(format!(
                    "{prefix} decision {id} is not covered by Traceability"
                ));
            }
        }
    }
    let sections: Vec<_> = rows
        .iter()
        .filter(|r| r.target.starts_with("SECTION "))
        .collect();
    let expected: Vec<_> = registry
        .iter()
        .copied()
        .filter(|id| !id.starts_with("REQ-12-20-"))
        .collect();
    if sections.len() != expected.len() {
        errors.push(format!(
            "P0 section coverage must contain {} entries; found {}",
            expected.len(),
            sections.len()
        ));
    }
    duplicates(
        sections.iter().map(|r| r.requirement),
        "P0 section coverage",
        errors,
    );
    for id in &expected {
        match sections.iter().find(|r| r.requirement == *id) {
            Some(r) => r.check(root, id, known, errors),
            None => errors.push(format!(
                "{id}: missing P0 section implementation/test coverage"
            )),
        }
    }
    for r in sections {
        if !expected.contains(&r.requirement) {
            errors.push(format!("{}: unexpected P0 section coverage", r.requirement));
        }
    }
    validate_cases(root, &cases, &targets, &rows, known, errors);
    Ok(ac.len())
}
pub(super) fn run(root: &Path, tickets: &[Ticket]) -> Result<()> {
    let trace = read(root, &format!("{AREA}TRACEABILITY.md"))?;
    let mut errors = Vec::new();
    let registry = requirements(root, &trace, &mut errors)?;
    let known: BTreeSet<_> = tickets.iter().map(|t| t.id.as_str()).collect();
    for (id, count) in groups(tickets) {
        if count > 1 {
            let paths = tickets
                .iter()
                .filter(|t| t.id == id)
                .map(|t| t.path.to_string_lossy())
                .collect::<Vec<_>>()
                .join(", ");
            errors.push(format!("Ticket ID {id} has duplicate files: {paths}"));
        }
    }
    let ac = coverage(root, &trace, &registry, &known, &mut errors)?;
    let sources = [
        read(root, &format!("{AREA}A-DECISION-MAPPING.md"))?,
        read(root, &format!("{AREA}open-decisions.md"))?,
        read(root, "requirements/13-decisions.md")?,
    ]
    .join("\n");
    let decisions: BTreeSet<_> = DECISION.find_iter(&sources).map(|m| m.as_str()).collect();
    for id in DECISION
        .find_iter(&trace)
        .map(|m| m.as_str())
        .collect::<BTreeSet<_>>()
    {
        if !decisions.contains(id) {
            errors.push(format!("{id}: missing decision source"));
        }
    }
    super::dependency::check(&trace, tickets, &mut errors);
    let normalized = effort::check(root, &trace, tickets, &mut errors)?;
    if !errors.is_empty() {
        return Err(format!(
            "Traceability validation failed:\n- {}",
            errors.join("\n- ")
        ));
    }
    println!(
        "Traceability validation passed: {ac} AC rows, {} ticket IDs, {normalized} normalized P0 person-days.",
        known.len()
    );
    Ok(())
}
