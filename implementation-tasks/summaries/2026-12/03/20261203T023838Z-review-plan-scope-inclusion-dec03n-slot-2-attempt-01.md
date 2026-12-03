# review-plan-scope-inclusion-dec03n 実行Summary

- Task: review-plan-scope-inclusion-dec03n
- Worker: slot-2
- Attempt: 7d562920-1615-42a8-b1b3-0c5fbdac67fa
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T02:38:38.713Z

## 実行結果

固定版 26d9455 と 81a55d6 の通常の初期計画生成・保存・Admission を静的に照合した。既存の26条件と保存済みグラフ23条件は確認できたが、指定された scope-proposals の照合結果を指定された読取範囲内で特定できず、全比較条件の実測結果は確定できない。

## 変更Path

- なし

## 検証

- git show / git grep（固定版の対象ソースと試験を読取）: 両コミットを確認し、旧生成・保存・Admission と Rust の生成・保存・競合判定を静的に照合した。テストや実入力の再生は行っていない。
- rg（指定 parity ディレクトリ内の既存照合結果を検索）: 初期計画26条件と保存済みグラフ23条件を確認。scope-proposals の名前に対応する結果は特定できなかった。

## Findings

- 報告（未検証）: 【scope-inclusion.ts：実測が必要】旧製品は request-plan-control.ts:1802-1860 から計画を生成し、同:691-695,720-738 で承認済み Contract の scope・制約・非目標を Plan／Task に渡す。task-plan-repository-storage.ts:291-330,700-709,961-969 は Plan と各 Task の inclusion を呼ぶ。旧 scope-inclusion.ts:815-829,859-1075 の比較は Contract scope／forbiddenScope の宣言済み repository、Project、goal、constraints・nonGoals の所属、Plan の repository・禁止範囲との重複・Contract 包含、Task の同じ metadata と禁止範囲・Plan 包含・Contract 包含。範囲包含は同一 repository かつ完全一致または区切り '/' を伴う子孫で、禁止範囲は双方向の包含を重複とする（同:569-583）。通常生成では Plan・Task scope と metadata が承認済み値から作られるため、任意の異なる Plan／Task metadata を注入する単体試験をそのまま製品入力とみなせない。Rust は request_initial_plan_proof.rs:59-87 で scope 等を読み、forbidden_scope を読まず、request_initial_plan_graph.rs:102-119,196-203,237-246 で scope を複製し、request_initial_plan_store.rs:20-44,61-64 で保存する。コード上は旧の禁止範囲重複判定に相当する確認が見えないが、実際に到達可能な承認済み Contract と配送結果は未観測。最小候補は、同一 repository の承認 scope='src'、forbiddenScope='src/private'、有効な plannedImpact を持つ Task 1件の通常配送と、forbiddenScope=[] の対照。承認段階でこの Contract が成立するか、成立する場合の両版の配送結果と Plan・Task・Queue・Impact 行数を観測する必要がある。旧単体試験 tests/unit/awop-03-06-scope-inclusion.test.ts:371-408,430-477,496-517 は包含・禁止範囲・metadata を検査するが、Rust の同一製品入力での結果ではない。既存 initial-plan-admission-cases.tsv:17-23 の未定義 path 項目は両版で拒否され、実際の承認 scope／forbiddenScope の比較ではない。scope-proposals の既存結果を特定できていないため、この候補が既検証かは未確定。
- 報告（未検証）: 【task-plan-workflow-admission.ts：残る観測】旧は同:118-165 で source・Request・Membership・Generation・Policy・Task 対応を確認して Impact を保存し、同:167-213,225-261 で現行 Map／Evidence、自己 semantic の unknown、peer の physical／semantic、Queue 後の再判定と決定保存を確認する。Rust は runner_conversation_delivery.rs:329-337、request_initial_plan_conflict.rs:20-81、request_initial_plan_store.rs:188-256 で対応する graph・競合・一括 Queue 予約・最終判定を実行する。既存 initial-plan-admission-cases.tsv:2-16,24-27 は調査1〜4件受理、5〜7件拒否、同じ箇所を変更する実装2〜7件拒否、Impact 欠落／空配列拒否、重複 Impact 2行受理を記録する。initial-plan-retained-graph-replay.tsv:2-24 は23条件を記録し、保存済み Plan／Task scope 変更は両版拒否（4,9行）、片方の Task の Group 紐付けを外すと旧 ACCEPTED／Rust 409（14行）。これは既知の再配送差であり、scope inclusion 自体の差ではない。これらの結果だけでは旧 Admission の全条件の一致は確定できない。追加候補は、他条件を正常に保った Task 1件で現行性を失った Map または Evidence を参照する入力と正常対照で、両版の拒否・応答と Plan／Task／Queue／Impact／Decision の増分、および同一 transaction の rollback を観測すること。既存ケースの範囲外かを scope-proposals 等の未特定結果と照合する必要がある。

## Follow-up

- scope-proposals の確認済み結果の正確なローカルパス、または結果本文を提示してほしい。これにより既検証入力を除き、最小の追加ケースを確定できる。
