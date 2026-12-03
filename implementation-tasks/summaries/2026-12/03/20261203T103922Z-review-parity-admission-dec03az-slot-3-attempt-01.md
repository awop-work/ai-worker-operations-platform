# review-parity-admission-dec03az 実行Summary

- Task: review-parity-admission-dec03az
- Worker: slot-3
- Attempt: a42589f3-9c6b-477f-bf97-6b2aa8deb7bc
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T10:39:22.355Z

## 実行結果

既存結果から、提案検査、初期計画登録、キュー選択・同時受領の主要経路を絞った。ただし、依頼にある「6ソース」の全対象を特定できず、6件すべての判定保留を解消する根拠は揃っていない。

## 変更Path

- なし

## 検証

- ローカルGitの26d9455・81a55d6の参照、および指定された比較資料の読取り: 両commitを確認。テストや実装は実行していない。

## Findings

- 報告（未検証）: 【観測：提案検査】旧の初期計画生成は26d9455のsrc/control-server/request/request-plan-control.ts:706–720、Rustは81a55d6のcrates/awop-control-plane/src/request_initial_plan_graph.rs:169–180で提案外の依存先を拒否する。docs/migrations/rust/2026-11-30-parity/initial-plan-graph-inputs.tsv:33のgraph-unknownは両版とも拒否し、タスクと依存辺を保存しない。通常草案・再計画の参照検査は別途未完であり、初期計画の結果を全提案へ一般化できない。根拠は同ディレクトリのordinary-provider-and-wait-recovery.md:39、source-decisions-result-and-wait.tsv:9。
- 報告（未検証）: 【観測：計画登録】旧のsrc/control-server/persistence/task-plan-repository-storage.ts:1087,1352からtask-plan-workflow-admission.ts:48へ接続し、Rustはcrates/awop-control-plane/src/runner_conversation_delivery.rs:329–337から検証・グラフ保存・キュー投入へ接続する。initial-plan-admission-cases.tsv:2の基準条件は双方受理し、タスク・キュー・影響を各1件保存した。plan-approved-row-fences.tsv:3のIMPACT-DRAFTは双方とも計画・タスク・キュー・影響・競合判断を保存しないが、受付記録増分は旧1、Rust 0である。
- 報告（未検証）: 【観測：計画登録の競合】admission-and-recovery-locks.tsv:4–5では、同じ復元世代行のロック中に旧のキュー投入は待機し、Rustの予約はNOWAITで55P03となる。これはロック取得の比較であり、2計画の同時配送後の最終応答・保存状態は未測定である。対応する旧task-plan-workflow-admission.ts:147–226とRust request_initial_plan_store.rs:188–255はsource-decisions-map-artifact-runner.tsv:11に記載されている。
- 報告（未検証）: 【観測：選択キュー】旧src/control-server/task-assignment/queue/queue-scheduler.ts:308のselectFairProjectCandidatesとRust crates/awop-control-plane/src/assignment.rs:128のfair_project_selectionは、Projectの並びに関する部品差がある。queue-project-order.tsv:3では90条件中23条件で同じ入力順の結果またはカーソルが異なり、旧の順に整列して渡すと差は0。queue-admission-and-slots.md:31–35は、旧の通常ワーカーと両版の当該汎用選択関数の呼出元を区別し、通常配布順での発現は確認していない。
- 報告（未検証）: 【観測：並行受領】receipt-concurrency.tsv:2,6では同じRunner・同じ操作キーの同時要求に対し、旧はACCEPTED／ACCEPTED、RustはACCEPTED／DUPLICATEだが、両版ともClaim・Lease・Execution・START命令は各1行で、確定後の再送は双方DUPLICATE。これは受領の並行結果であり、上記の2計画同時配送を証明するものではない。
- 報告（未検証）: 【未解決】対象となる6ソースの明示的な一覧が契約中にないため、上記の観測を6ソースすべてに対応付けることはできない。既存の比較表を超えて未記載の枝を推定していない。

## Follow-up

- 判定対象の6ソースのパス、またはそれらを列挙する既存資料の行を提示してほしい。
