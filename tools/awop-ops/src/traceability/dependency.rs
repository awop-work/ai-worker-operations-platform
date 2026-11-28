use super::*;
static SEPARATOR: LazyLock<Regex> = LazyLock::new(|| re(r"\s*[〜～~–—-]\s*AWOP-"));
static REFERENCES: LazyLock<Regex> = LazyLock::new(|| {
    re(
        r"AWOP-[0-9]{2}-[0-9]{2}\s*[〜～~–—-]\s*AWOP-[0-9]{2}-[0-9]{2}|AWOP-[0-9]{2}\s*[〜～~–—-]\s*AWOP-[0-9]{2}|AWOP-[0-9]{2}(?:-[0-9]{2}(?:-[A-Z0-9]+)*)?",
    )
});
fn expand(reference: &str) -> Vec<String> {
    let Some(split) = SEPARATOR.find(reference) else {
        return vec![reference.into()];
    };
    let first = &reference[5..split.start()];
    let last = &reference[split.end()..];
    let (prefix, a, b) = match (first.split_once('-'), last.split_once('-')) {
        (Some((area, a)), Some((end_area, b))) if area == end_area => {
            (format!("AWOP-{area}-"), a, b)
        }
        (None, None) => ("AWOP-".into(), first, last),
        _ => return vec![reference.into()],
    };
    let (a, b) = (a.parse::<usize>().unwrap(), b.parse::<usize>().unwrap());
    if a > b {
        return vec![reference.into()];
    }
    (a..=b).map(|n| format!("{prefix}{n:02}")).collect()
}
fn visit<'a>(
    id: &'a str,
    graph: &'a BTreeMap<String, Vec<String>>,
    done: &mut BTreeSet<&'a str>,
    stack: &mut Vec<&'a str>,
    errors: &mut Vec<String>,
) {
    if done.contains(id) {
        return;
    }
    if let Some(i) = stack.iter().position(|&v| v == id) {
        let mut cycle = stack[i..].to_vec();
        cycle.push(id);
        errors.push(format!("dependency cycle: {}", cycle.join(" -> ")));
        return;
    }
    stack.push(id);
    if let Some(dependencies) = graph.get(id) {
        for dep in dependencies {
            visit(dep, graph, done, stack, errors);
        }
    }
    stack.pop();
    done.insert(id);
}
pub(super) fn check(trace: &str, tickets: &[Ticket], errors: &mut Vec<String>) {
    let alias = re(r"^AWOP-[0-9]{2}$");
    let area = re(r"^AREA-([0-9]{2})$");
    let mut aliases = BTreeMap::new();
    let section = trace
        .split_once("## AWOP依存の正規化")
        .map_or("", |(_, v)| v.split("## P0工数").next().unwrap_or(""));
    let mut graph = BTreeMap::new();
    for row in section.lines().map(cells) {
        if let [from, to, ..] = &row[..]
            && alias.is_match(from)
            && let Some(m) = area.captures(to)
        {
            aliases.insert(*from, *to);
            graph.insert(
                (*to).to_string(),
                tickets
                    .iter()
                    .filter(|t| t.id[5..7] == m[1])
                    .map(|t| t.id.clone())
                    .collect(),
            );
        }
    }
    for id in series("AWOP", 13) {
        if !aliases.contains_key(id.as_str()) {
            errors.push(format!("{id}: missing dependency alias"));
        }
    }
    let known: BTreeSet<_> = tickets.iter().map(|t| t.id.as_str()).collect();
    for t in tickets {
        let mut deps = Vec::new();
        let mut seen = BTreeSet::new();
        let text = t
            .body
            .lines()
            .find_map(|s| s.strip_prefix("- 依存："))
            .unwrap_or("");
        for dep in REFERENCES.find_iter(text).flat_map(|m| expand(m.as_str())) {
            if !seen.insert(dep.clone()) {
                errors.push(format!("{}: duplicate dependency reference {dep}", t.id));
            } else if known.contains(dep.as_str()) {
                deps.push(dep);
            } else if let Some(target) = aliases.get(dep.as_str()) {
                deps.push((*target).into());
            } else {
                errors.push(format!("{}: missing or ambiguous dependency {dep}", t.id));
            }
        }
        graph.insert(t.id.clone(), deps);
    }
    let mut done = BTreeSet::new();
    for id in tickets
        .iter()
        .map(|t| t.id.as_str())
        .chain(aliases.values().copied())
    {
        visit(id, &graph, &mut done, &mut Vec::new(), errors);
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn dependency_ranges_preserve_ambiguous_references() {
        assert_eq!(
            expand("AWOP-04-01〜AWOP-04-03"),
            ["AWOP-04-01", "AWOP-04-02", "AWOP-04-03"]
        );
        assert_eq!(expand("AWOP-02–AWOP-03"), ["AWOP-02", "AWOP-03"]);
        assert_eq!(expand("AWOP-04-01〜AWOP-05-02"), ["AWOP-04-01〜AWOP-05-02"]);
    }
}
