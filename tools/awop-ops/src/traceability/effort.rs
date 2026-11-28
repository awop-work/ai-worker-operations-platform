use super::*;
const EXEMPTIONS: [(&str, &str); 3] = [
    (
        "AWOP-02-02-D4",
        "Wave品質レビュー追補（D0〜D3の見積もり・実装Scopeには追加計上しない）",
    ),
    ("AWOP-08-01-C3", "Test-onlyのWave品質レビュー追補"),
    (
        "AWOP-02-02-D5",
        "Wave品質レビュー追補（D3 Project一覧のSession検証境界）",
    ),
];
static ESTIMATE: LazyLock<Regex> = LazyLock::new(|| re(r"[0-9]+(?:\.[0-9]+)?"));
struct Record<'a> {
    id: &'a str,
    priority: &'a str,
    days: Option<f64>,
    excluded: bool,
}
fn values<'a>(body: &'a str, prefix: &str) -> Vec<&'a str> {
    body.lines()
        .filter_map(|s| s.strip_prefix(prefix))
        .map(str::trim)
        .collect()
}
fn record<'a>(t: &'a Ticket, errors: &mut Vec<String>) -> Record<'a> {
    let id = t.id.as_str();
    let priority = values(&t.body, "- 優先度：").first().copied().unwrap_or("");
    let days = values(&t.body, "- 見積もり：")
        .first()
        .and_then(|s| ESTIMATE.find(s))
        .and_then(|v| v.as_str().parse().ok());
    let kinds = values(&t.body, "- 種別：");
    let metadata = values(&t.body, "- P0工数：");
    let expected = EXEMPTIONS
        .iter()
        .find(|(key, _)| *key == id)
        .map(|(_, v)| *v);
    let special = expected.is_some() || EXEMPTIONS.iter().any(|(_, v)| kinds.contains(v));
    let excluded =
        priority == "P0" && metadata == ["対象外"] && expected.is_some_and(|v| kinds == [v]);
    let issue = if priority != "P0" && (!metadata.is_empty() || special) {
        Some("P0 effort exclusion metadata requires a P0 Ticket")
    } else if priority == "P0" && metadata.is_empty() && special {
        Some("P0 effort exclusion metadata is missing")
    } else if priority == "P0" && !metadata.is_empty() && !excluded {
        Some("invalid P0 effort exclusion metadata")
    } else {
        None
    };
    if let Some(msg) = issue {
        errors.push(format!("{id}: {msg}"));
    }
    if priority == "P0" && !excluded && days.is_none() {
        errors.push(format!("{id}: P0 estimate is missing or non-numeric"));
    }
    Record {
        id,
        priority,
        days,
        excluded,
    }
}
#[derive(Default)]
struct Index {
    listed: BTreeSet<String>,
    children: BTreeMap<String, BTreeSet<String>>,
    transfers: BTreeSet<String>,
}
impl Index {
    fn add(&mut self, body: &str) {
        static HEADING: LazyLock<Regex> = LazyLock::new(|| re(r"^#{1,6}\s+"));
        static EXEMPT: LazyLock<Regex> = LazyLock::new(|| re(r"P0工数\s*[:：]?\s*対象外"));
        self.listed.extend(ids(body).into_iter().map(str::to_owned));
        let mut active = false;
        let mut transfer = false;
        let mut heading_parent = None;
        for line in body.lines() {
            if HEADING.is_match(line) {
                transfer = line.contains("後続Waveへ移管した実経路Ticket");
                active =
                    transfer || line.contains("分割済み子チケット") || line.contains("分割結果");
                heading_parent = ids(line).into_iter().find(|s| s.len() == 10);
                continue;
            }
            if !active || !line.starts_with('|') || EXEMPT.is_match(line) {
                continue;
            }
            let row = cells(line);
            let Some(first) = row.first() else { continue };
            let first_ids = ids(first);
            let second_ids = ids(row.get(1).copied().unwrap_or(""));
            let explicit = first_ids
                .iter()
                .copied()
                .find(|id| id.len() == 10 && second_ids.iter().any(|s| s != id));
            let children = if explicit.is_some() {
                second_ids
            } else {
                first_ids
            };
            let inferred = children.first().filter(|c| c.len() > 10).map(|c| &c[..10]);
            let Some(parent) = explicit.or(heading_parent).or(inferred) else {
                continue;
            };
            for child in children {
                if child == parent
                    || (explicit.is_none()
                        && heading_parent.is_none()
                        && !child.starts_with(&format!("{parent}-")))
                {
                    continue;
                }
                if transfer {
                    self.transfers.insert(parent.into());
                }
                self.children
                    .entry(parent.into())
                    .or_default()
                    .insert(child.into());
            }
        }
    }
    fn load(root: &Path) -> Result<Self> {
        let mut index = Self::default();
        for area in files(&root.join("implementation-tasks"))? {
            let path = area.join("README.md");
            if area.symlink_metadata().is_ok_and(|m| m.is_dir()) && path.exists() {
                index.add(&fs::read_to_string(path).map_err(|_| "Could not read area index")?);
            }
        }
        index.children.retain(|parent, children| {
            index.transfers.contains(parent)
                || children
                    .iter()
                    .all(|c| c.starts_with(&format!("{parent}-")))
        });
        Ok(index)
    }
}
#[derive(Clone, Copy, Default)]
struct Days {
    raw: f64,
    excluded: f64,
}
impl Days {
    fn normalized(self) -> f64 {
        self.raw - self.excluded
    }
}
fn calculate(
    index: &Index,
    records: &[Record],
    errors: &mut Vec<String>,
) -> BTreeMap<String, Days> {
    let by_id: BTreeMap<_, _> = records.iter().map(|r| (r.id, r)).collect();
    let mut areas: BTreeMap<String, Days> = BTreeMap::new();
    for r in records {
        if r.priority == "P0" && !r.excluded && index.listed.contains(r.id) {
            areas.entry(r.id[5..7].into()).or_default().raw += r.days.unwrap_or_default();
        }
    }
    for (parent, children) in &index.children {
        let Some(p) = by_id.get(parent.as_str()) else {
            continue;
        };
        if p.priority != "P0" {
            errors.push(format!(
                "{parent}: excluded parent must be an existing P0 Ticket"
            ));
            continue;
        }
        if p.days.is_none() {
            errors.push(format!(
                "{parent}: excluded parent must have a numeric estimate"
            ));
        }
        let valid = children.iter().all(|id| {
            by_id
                .get(id.as_str())
                .is_some_and(|c| c.priority == "P0" && !c.excluded && c.days.is_some())
        });
        if !valid {
            errors.push(format!(
                "{parent}: replacement children must be existing P0 Tickets with numeric estimates"
            ));
        }
        let total: f64 = children
            .iter()
            .filter_map(|id| by_id.get(id.as_str())?.days)
            .sum();
        if let Some(days) = p.days {
            if total != days {
                errors.push(format!(
                    "{parent}: child estimate total {total} does not equal excluded {days}"
                ));
            } else if valid
                && !p.excluded
                && index.listed.contains(parent)
                && children.is_subset(&index.listed)
            {
                areas.entry(parent[5..7].into()).or_default().excluded += days;
            }
        }
    }
    areas
}
fn table(
    section: &str,
    trace: bool,
    areas: &BTreeMap<String, Days>,
    total: Days,
    errors: &mut Vec<String>,
) -> f64 {
    static ROW: LazyLock<Regex> = LazyLock::new(|| re(r"^IP-[0-9]{2}$"));
    static NUMBER: LazyLock<Regex> = LazyLock::new(|| re(r"^[+-]?[0-9]+(?:\.[0-9]+)?$"));
    let label = if trace {
        "TRACEABILITY.md P0 effort"
    } else {
        "implementation-plan.md re-estimate"
    };
    let source = if trace { "TRACEABILITY" } else { "plan" };
    let rows: Vec<_> = section
        .lines()
        .map(cells)
        .filter(|r| r.first().is_some_and(|s| ROW.is_match(s)))
        .collect();
    if rows.len() != 13 {
        errors.push(format!(
            "{label} table must contain 13 IP rows; found {}",
            rows.len()
        ));
    }
    let mut sums = [0.0; 5];
    let mut seen = BTreeSet::new();
    for row in rows {
        let ip = row[0];
        if !seen.insert(ip) && trace {
            errors.push(format!("{label} table has duplicate row {ip}"));
        }
        let mut numbers = [f64::NAN; 5];
        for (i, s) in row.iter().skip(1).take(5).enumerate() {
            let s = s.replace("人日", "");
            if NUMBER.is_match(&s) {
                numbers[i] = s.parse().unwrap_or(f64::NAN);
            }
        }
        for (i, x) in numbers.iter().enumerate() {
            sums[i] += x;
        }
        let [standard, raw, excluded, normalized, delta] = numbers;
        let a = areas.get(&ip[3..]).copied().unwrap_or_default();
        if [raw, excluded, normalized] != [a.raw, a.excluded, a.normalized()] {
            errors.push(format!(
                "{ip}: {source} P0 values {raw}/{excluded}/{normalized} do not match {}/{}/{}",
                a.raw,
                a.excluded,
                a.normalized()
            ));
        }
        if delta != normalized - standard {
            errors.push(format!(
                "{ip}: {source} delta does not equal normalized minus standard"
            ));
        }
    }
    if trace {
        for ip in series("IP", 13) {
            if !seen.contains(ip.as_str()) {
                errors.push(format!("{label} table is missing {ip}"));
            }
        }
    }
    let [standard, raw, excluded, normalized, delta] = sums;
    let total_label = if trace {
        "TRACEABILITY.md P0 effort"
    } else {
        "implementation-plan.md"
    };
    if [raw, excluded, normalized] != [total.raw, total.excluded, total.normalized()] {
        errors.push(format!(
            "{total_label} total does not match calculated P0 effort"
        ));
    }
    let standard_label = if trace {
        "TRACEABILITY.md P0"
    } else {
        "implementation-plan.md"
    };
    if standard != 950.0 || delta != 33.0 {
        errors.push(format!(
            "{standard_label} standard/delta must remain 950/+33; found {standard}/{delta}"
        ));
    }
    standard
}
pub(super) fn check(
    root: &Path,
    trace: &str,
    tickets: &[Ticket],
    errors: &mut Vec<String>,
) -> Result<f64> {
    let index = Index::load(root)?;
    let records: Vec<_> = tickets.iter().map(|t| record(t, errors)).collect();
    let areas = calculate(&index, &records, errors);
    let total = areas.values().fold(Days::default(), |a, b| Days {
        raw: a.raw + b.raw,
        excluded: a.excluded + b.excluded,
    });
    let section = trace
        .split_once("## P0工数の正規化")
        .map_or("", |(_, s)| s.split("\n## ").next().unwrap_or(""));
    table(section, true, &areas, total, errors);
    let plan = read(root, "implementation-plan.md")?;
    let section = plan
        .split_once("### 4.2 AWOP-13-08のTraceabilityと正規化再見積もり")
        .map_or("", |(_, s)| s);
    let standard = table(section, false, &areas, total, errors);
    for text in [
        format!("P0の生集計は{}人日", total.raw),
        format!("正規化値は{}人日", total.normalized()),
        format!("差分は+{}人日", total.normalized() - standard),
    ] {
        if !trace.contains(&text) {
            errors.push(format!(
                "TRACEABILITY.md is missing effort statement: {text}"
            ));
        }
    }
    let p1: Vec<_> = records.iter().filter(|r| r.priority == "P1").collect();
    let days: f64 = p1.iter().filter_map(|r| r.days).sum();
    if p1.len() != 8 || days != 20.0 {
        errors.push(format!(
            "P1 exclusion must remain 8 tickets/20 days; found {}/{days}",
            p1.len()
        ));
    }
    Ok(total.normalized())
}
