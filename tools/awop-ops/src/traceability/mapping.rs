use super::*;
pub(super) fn run(root: &Path, list: &[Ticket]) -> Result<()> {
    let mapping = read(root, &format!("{AREA}A-DECISION-MAPPING.md"))?;
    let requirements = read(root, "requirements/13-decisions.md")?;
    let acceptance = ranges(&read(root, "requirements/12-acceptance-scenarios.md")?);
    let mut errors = Vec::new();
    let tickets = groups(list);
    for (id, count) in &tickets {
        if *count > 1 {
            errors.push(format!("Ticket ID {id} has {count} files"));
        }
    }
    let decisions = series("A", 24);
    let pattern = re(r"A-[0-9]{2}");
    let declared: BTreeSet<_> = pattern
        .find_iter(&requirements)
        .map(|m| m.as_str())
        .collect();
    if decisions.iter().any(|id| !declared.contains(id.as_str())) {
        errors.push("requirements/13-decisions.md must contain A-01 through A-24 exactly as the mapping source".into());
    }
    if !read(root, &format!("{AREA}README.md"))?.contains("(./A-DECISION-MAPPING.md)") {
        errors.push("13-decisions README must link to A-DECISION-MAPPING.md".into());
    }
    let row = re(r"^\|\s*A-[0-9]{2}\s*\|");
    let rows: Vec<_> = mapping
        .lines()
        .filter(|l| row.is_match(l))
        .map(cells)
        .collect();
    for id in &decisions {
        let count = rows
            .iter()
            .filter(|r| r.first() == Some(&id.as_str()))
            .count();
        if count != 1 {
            errors.push(format!("{id} appears {count} times in the mapping table"));
        }
    }
    for row in &rows {
        if !decisions.iter().any(|d| *d == row[0]) {
            errors.push(format!("Unexpected decision ID {}", row[0]));
        }
    }
    let mut mapped = BTreeMap::new();
    let verify = re(r"^AWOP-12-[0-9]{2}$");
    let all_ac = ranges("AC-01〜AC-22");
    for r in &rows {
        let id = r[0];
        let [_, summary, primary, related, verification, evidence] = r.as_slice() else {
            errors.push(format!("{id}: expected 6 table columns, found {}", r.len()));
            continue;
        };
        if summary.is_empty()
            || evidence.is_empty()
            || matches!(*evidence, "なし" | "未定")
            || evidence.eq_ignore_ascii_case("TBD")
        {
            errors.push(format!("{id}: summary and planned evidence are required"));
        }
        let p = ids(primary);
        let related_ids = ids(related);
        let v = ids(verification);
        if p.len() != 1 {
            errors.push(format!(
                "{id}: expected one primary ticket, found {}",
                p.len()
            ));
        }
        if related_ids.iter().collect::<BTreeSet<_>>().len() != related_ids.len() {
            errors.push(format!("{id}: duplicate related ticket reference"));
        }
        if p.iter().any(|s| related_ids.contains(s)) {
            errors.push(format!("{id}: primary ticket is also listed as related"));
        }
        for t in &related_ids {
            if !related.contains(&format!("`{t}`（")) {
                errors.push(format!(
                    "{id}: related ticket {t} needs a non-duplicate responsibility"
                ));
            }
        }
        if !v.iter().any(|s| verify.is_match(s)) {
            errors.push(format!(
                "{id}: a concrete AWOP-12 verification ticket is required"
            ));
        }
        mapped.insert(
            id,
            p.iter()
                .chain(&related_ids)
                .copied()
                .collect::<BTreeSet<_>>(),
        );
        let ac = ranges(verification);
        if ac.is_empty() && !verification.contains("20.1") {
            errors.push(format!(
                "{id}: an AC or 20.1 verification target is required"
            ));
        }
        for a in &ac {
            if !acceptance.contains(a) {
                errors.push(format!("{id}: unknown acceptance target {a}"));
            }
        }
        if id == "A-08" {
            for a in all_ac.difference(&ac) {
                errors.push(format!("{id}: missing acceptance target {a}"));
            }
        }
        for t in p.into_iter().chain(related_ids).chain(v) {
            if !tickets.contains_key(t) {
                errors.push(format!("{id}: missing ticket {t}"));
            }
        }
    }
    for t in list {
        if t.id == "AWOP-13-01" {
            continue;
        }
        let line = t
            .body
            .lines()
            .find_map(|l| l.strip_prefix("- 対応要件："))
            .unwrap_or_default();
        let ids: BTreeSet<_> = pattern.find_iter(line).map(|m| m.as_str()).collect();
        for id in ids {
            if decisions.iter().any(|d| d == id)
                && !mapped.get(id).is_some_and(|s| s.contains(t.id.as_str()))
            {
                errors.push(format!(
                    "{} declares {id} but is absent from that mapping row",
                    t.id
                ));
            }
        }
    }
    if !errors.is_empty() {
        return Err(format!(
            "Decision mapping validation failed:\n- {}",
            errors.join("\n- ")
        ));
    }
    println!(
        "Decision mapping validation passed: {} decisions, {} ticket IDs checked.",
        rows.len(),
        tickets.len()
    );
    Ok(())
}
