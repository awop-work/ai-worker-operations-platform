# review-scope-input-closures-dec03k 実行Summary

- Task: review-scope-input-closures-dec03k
- Worker: slot-1
- Attempt: 54b1ad70-e981-40ca-88fb-3700b84436d3
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T00:10:05.903Z

## 実行結果

旧 Scope Inclusion の呼出元と Rust の一部の実行入口を静的に照合した。初回計画では承認済み範囲をコピーすること、後続処理にはパス包含と禁止範囲の比較があることを確認した。ただし、全呼出元の Rust 対応付けと旧テストの全入力の結果導出は未完了のため、移植の完全性は判定できない。

## 変更Path

- なし

## 検証

- git show / git grep: 26d9455 と 81a55d6 の指定範囲: 静的調査を実施。Git は一時キャッシュを作成できない警告を出したが、対象ソースの読み取り結果は得られた。テストや実装は実行していない。

## Findings

- 報告（未検証）: 観測事実: 旧 src/control-server/task-contract/scope-inclusion.ts:570 の containsScope と :580 の overlapsScope は、同一 repository の完全一致または区切り文字 '/' を伴う子孫関係を使う。Rust crates/awop-control-plane/src/runner_workflow_explore_result.rs:117 の Scope::covers と :372 の followup_scope は同じ包含・双方向の禁止範囲重複を使う。旧テスト tests/unit/awop-03-06-scope-inclusion.test.ts:371 の contract=src、plan=src/control、task=src/control/task.ts は、この Rust のパス判定でも包含される。一方、:430 の task=src2/other.ts は src の子孫ではなく拒否される。これは範囲判定の対応であり、構造化 reason の一致まで示すものではない。
- 報告（未検証）: 観測事実: 旧 task-plan-repository-storage.ts:291、:311 は Plan と Task に scope、goal、constraints、nonGoals を渡して評価し、:961、:700 で利用する。Rust request_initial_plan_proof.rs:60 は承認済み Contract から値を読み、request_initial_plan_graph.rs:196-203、:237-246 は初回 Plan と各 Task に Contract scope をコピーし、Plan の goal・constraints・nonGoals もコピーする。したがって初回計画の scope 部分で旧汎用 API を直接呼ばないことだけでは機能喪失と判定できない。ただし同 graph :154 は Task goal を提案から取得するため、旧 Task goal 比較との実際の入口上の差は追加追跡が必要。
- 報告（未検証）: 観測事実: 旧 normalizeExecutionScope は :268、evaluateScopeInclusion は :1097 にあり、後者は Plan 保存のほか child-task-proposal.ts:495,533、evaluator-input-contract.ts:696、explore-worker-command-contract.ts:511,516、explore-worker-result-contract.ts:794、implementation-worker-command-contract.ts:687、implementation-worker-result-contract.ts:557,594,618 で使用される。旧 isScopeIncluded :1118 と assertScopeIncluded :1136 には指定された旧 src/tests 内で外部呼出が見つからず、旧内部向けの公開ラッパーと分類できる。Rust の followup_scope は scope の重複、Plan・Contract 外、禁止範囲との重複を拒否するが、旧 API の goal・constraints・nonGoals、project、repository の全検査や理由配列を単独では再現しない。これらを別の入口が補うかは未確認であり、製品上の未移植とはまだ断定できない。

## Follow-up

- 残りの旧 normalizeExecutionScope と evaluateScopeInclusion の全呼出元を、それぞれ Rust の入口・判定・利用目的に対応付ける。
- 旧テストの :395、:430、:456、:480、:496、:525 の具体的入力ごとに、Rust の入力可能性と固定コードまたは既存比較から得られる結果を記録する。特に JavaScript descriptor、部分 Contract、理由配列は Rust の JSON 境界と区別する。
- Contract 承認から初回計画保存までの呼出経路と Task goal 比較を追い、動作差が現行起動で到達可能か判定する。
