use super::*;
use sha2::{Digest, Sha256};
const FIELDS: [&str; 12] = [
    "状態",
    "Revision",
    "決定責任者",
    "必須Review",
    "期限 / Gate",
    "選択肢または決める項目",
    "影響チケット",
    "現行初期値",
    "最終決定値",
    "承認記録",
    "Decision Hash",
    "反映先",
];
fn roles(s: &str) -> String {
    norm(s)
        .split([',', '、', '，', ';', '；'])
        .map(str::trim)
        .filter(|v| !v.is_empty())
        .collect::<BTreeSet<_>>()
        .into_iter()
        .collect::<Vec<_>>()
        .join(",")
}
fn revision(s: &str) -> Option<u64> {
    if s.is_empty() || !s.bytes().all(|b| b.is_ascii_digit()) {
        return None;
    }
    s.parse().ok().filter(|n| *n > 0)
}
fn pending(s: &str) -> bool {
    matches!(s, "" | "未定" | "TBD" | "なし" | "-")
}
fn valid_hash(s: &str) -> bool {
    let v = norm(s).to_ascii_lowercase();
    v.strip_prefix("sha256:")
        .is_some_and(|h| h.len() == 64 && h.bytes().all(|b| b.is_ascii_hexdigit()))
}
struct History<'a> {
    fields: Vec<&'a str>,
}
impl History<'_> {
    fn val(&self, n: usize) -> &str {
        self.fields.get(n).copied().unwrap_or("")
    }
}
pub(super) fn run(root: &Path, list: &[Ticket]) -> Result<()> {
    let table = read(root, &format!("{AREA}open-decisions.md"))?;
    let order = read(root, "implementation-tasks/EXECUTION_ORDER.md")?;
    let req = read(root, "requirements/13-decisions.md")?;
    let expected = series("B", 8);
    let mut errors = Vec::new();
    let mut gates = BTreeMap::new();
    let mut histories: BTreeMap<&str, Vec<History>> = BTreeMap::new();
    let mut sections = Vec::new();
    let heading = re(r"(?m)^## (B-[0-9]{2})$");
    let sections_pos: Vec<_> = heading.captures_iter(&table).collect();
    for (i, m) in sections_pos.iter().enumerate() {
        let start = m.get(0).unwrap().end();
        let end = sections_pos
            .get(i + 1)
            .map(|n| n.get(0).unwrap().start())
            .unwrap_or_else(|| {
                table[start..]
                    .find("\n## 承認と反映の手順")
                    .map_or(table.len(), |v| v + start)
            });
        sections.push((m.get(1).unwrap().as_str(), &table[start..end]));
    }
    if expected.iter().any(|id| !req.contains(id)) {
        errors.push("requirements/13-decisions.mdにはB-01〜B-08が必要です".into());
    }
    if !read(root, &format!("{AREA}README.md"))?.contains("(./open-decisions.md)") {
        errors.push("13-decisions READMEからopen-decisions.mdへのLinkが必要です".into());
    }
    let gate = re(r"^(B-[0-9]{2})");
    for line in order.lines() {
        let c = cells(line);
        if let Some(id) = c.first().and_then(|v| gate.find(v)) {
            gates.insert(id.as_str(), ids(c.get(1).unwrap_or(&"")));
        }
    }
    for id in &expected {
        if gates.get(id.as_str()).is_none_or(Vec::is_empty) {
            errors.push(format!(
                "EXECUTION_ORDER.mdに{id}の決定Gate Ticketがありません"
            ));
        }
    }
    if sections.len() != 8 {
        errors.push(format!("B IDは8件必要です。検出件数: {}", sections.len()));
    }
    for id in &expected {
        let n = sections.iter().filter(|(v, _)| v == id).count();
        if n != 1 {
            errors.push(format!("{id}は1件必要です。検出件数: {n}"));
        }
    }
    for (id, _) in &sections {
        if !expected.iter().any(|v| v == id) {
            errors.push(format!("対象外のB IDがあります: {id}"));
        }
    }
    let utc = re(r"^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z$");
    let row = re(r"^\| B-[0-9]{2} \|");
    let bad_path = re(r"https?://|(^|`)/|\.\.");
    for line in table.lines().filter(|l| row.is_match(l)) {
        let r = History {
            fields: cells(line),
        };
        let id = r.fields[0];
        let mut problems = Vec::new();
        if !expected.iter().any(|s| s == id) {
            problems.push("対象外のB ID".to_string());
        }
        if revision(r.val(1)).is_none() {
            problems.push("承認履歴のRevisionが不正".into());
        }
        if !utc.is_match(r.val(2)) {
            problems.push("UTC承認日時が不正".into());
        }
        for (i, label) in [
            "決定内容",
            "決定責任者",
            "必須Review",
            "Evidence",
            "反映先",
            "Decision Hash",
        ]
        .iter()
        .enumerate()
        {
            if pending(r.val(i + 3)) {
                problems.push(format!("{label}が空または未確定"));
            }
        }
        if !valid_hash(r.val(8)) {
            problems.push("承認履歴のDecision Hashが不正".into());
        }
        if bad_path.is_match(r.val(6)) {
            problems.push("EvidenceはRepository相対Pathで記録する必要があります".into());
        }
        if !problems.is_empty() {
            errors.push(format!("{id}: {}", problems.join("、")));
        }
        histories.entry(id).or_default().push(r);
    }
    for (id, rows) in &histories {
        for w in rows.windows(2) {
            if let (Some(a), Some(b)) = (revision(w[0].val(1)), revision(w[1].val(1)))
                && a >= b
            {
                errors.push(format!(
                    "{id}の承認履歴Revisionは単調増加である必要があります"
                ));
            }
        }
    }
    let counts = groups(list);
    let quoted = re(&format!("`({TICKET})`"));
    for (id, body) in sections {
        let field = |name: &str| {
            let prefix = format!("- {name}:");
            body.lines()
                .find_map(|l| l.strip_prefix(&prefix))
                .unwrap_or("")
                .trim()
        };
        for f in FIELDS {
            if field(f).is_empty() {
                errors.push(format!("{id}の必須欄が空または欠落しています: {f}"));
            }
        }
        let state = norm(field("状態"));
        let rev = norm(field("Revision"));
        let n = revision(&rev);
        if !matches!(state.as_str(), "OPEN" | "APPROVED") {
            errors.push(format!(
                "{id}の状態はOPENまたはAPPROVEDである必要があります"
            ));
        }
        if n.is_none() {
            errors.push(format!("{id}のRevisionは1以上の整数である必要があります"));
        }
        let refs = |s: &str| {
            quoted
                .captures_iter(s)
                .map(|m| m[1].to_owned())
                .collect::<BTreeSet<_>>()
        };
        let affected = refs(field("影響チケット"));
        if affected.is_empty() {
            errors.push(format!("{id}に影響チケットがありません"));
        }
        for t in &affected {
            let count = counts.get(t.as_str()).copied().unwrap_or(0);
            if count != 1 {
                errors.push(format!("{id}の参照先{t}は1件必要です。検出件数: {count}"));
            }
        }
        for t in gates.get(id).into_iter().flatten() {
            if !field("期限 / Gate").contains(t) {
                errors.push(format!("{id}の期限 / Gateに{t}がありません"));
            }
            if !affected.contains(*t) {
                errors.push(format!("{id}の影響チケットにGate対象{t}がありません"));
            }
        }
        for t in refs(field("反映先")) {
            let count = counts.get(t.as_str()).copied().unwrap_or(0);
            if count != 1 {
                errors.push(format!("{id}の反映先{t}は1件必要です。検出件数: {count}"));
            }
        }
        let latest = histories.get(id).and_then(|rows| rows.last());
        let decision = norm(field("最終決定値"));
        let hash = norm(field("Decision Hash")).to_ascii_lowercase();
        if state == "OPEN" {
            if !field("承認記録").contains("未承認") {
                errors.push(format!("{id}はOPENですが承認記録が未承認を示していません"));
            }
            if let (Some(cur), Some(last)) = (n, latest.and_then(|r| revision(r.val(1))))
                && cur <= last
            {
                errors.push(format!(
                    "{id}を改訂してOPENへ戻す場合は、承認履歴より大きいRevisionが必要です"
                ));
            }
            if hash != "-" {
                errors.push(format!(
                    "{id}のOPEN状態のDecision Hashは-である必要があります"
                ));
            }
            if decision != "未承認" {
                errors.push(format!(
                    "{id}のOPEN状態の最終決定値は未承認である必要があります"
                ));
            }
        } else if state == "APPROVED" {
            if field("承認記録").contains("未承認") {
                errors.push(format!("{id}はAPPROVEDですが承認記録が未承認のままです"));
            }
            if pending(&decision) || decision == "未承認" {
                errors.push(format!("{id}はAPPROVEDですが最終決定値が未確定です"));
            }
            let Some(last) = latest else {
                errors.push(format!("{id}: APPROVEDには承認履歴が必要です"));
                continue;
            };
            if revision(last.val(1)) != n {
                errors.push(format!(
                    "{id}: 現在のRevision {rev}と最新承認履歴のRevision {}が一致しません",
                    last.val(1)
                ));
            }
            for (i, f) in [(4, "決定責任者"), (5, "必須Review"), (3, "最終決定値")] {
                let same = if i == 5 {
                    roles(last.val(i)) == roles(field(f))
                } else {
                    norm(last.val(i)) == norm(field(f))
                };
                if !same {
                    errors.push(format!(
                        "{id}: {f}が現在のsectionと最新承認履歴で一致しません"
                    ));
                }
            }
            let canonical = [
                ("decisionOwner", "決定責任者"),
                ("requiredReviews", "必須Review"),
                ("deadline", "期限 / Gate"),
                ("decisionItems", "選択肢または決める項目"),
                ("affectedTickets", "影響チケット"),
                ("initialValue", "現行初期値"),
                ("finalDecision", "最終決定値"),
                ("reflectedTargets", "反映先"),
            ]
            .map(|(key, f)| {
                format!(
                    "{key}={}",
                    if key == "requiredReviews" {
                        roles(field(f))
                    } else {
                        norm(field(f))
                    }
                )
            })
            .join("\n");
            let expected = format!("sha256:{:x}", Sha256::digest(canonical.as_bytes()));
            if hash != expected {
                errors.push(format!(
                    "{id}: 現在のDecision Hashがsectionの決定内容と一致しません"
                ));
            }
            if norm(last.val(8)).to_ascii_lowercase() != expected {
                errors.push(format!(
                    "{id}: 最新承認履歴のDecision Hashが現在の決定内容と一致しません"
                ));
            }
        }
    }
    for (id, count) in counts {
        if count > 1 {
            errors.push(format!("Repository内でTicket IDが重複しています: {id}"));
        }
    }
    if errors.is_empty() {
        println!("OK: 8件のB ID、必須欄、影響チケット参照を確認しました");
        Ok(())
    } else {
        Err(format!("ERROR: {}", errors.join("\nERROR: ")))
    }
}
