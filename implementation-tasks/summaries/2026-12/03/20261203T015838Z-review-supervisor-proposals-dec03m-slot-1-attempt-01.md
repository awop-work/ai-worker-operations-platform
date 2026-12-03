# review-supervisor-proposals-dec03m 実行Summary

- Task: review-supervisor-proposals-dec03m
- Worker: slot-1
- Attempt: 2e18c8cc-e320-41b0-b29d-69d9004971f3
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T01:58:38.926Z

## 実行結果

固定版 26d9455 と 81a55d6 のソースおよび既存照合結果を読み取り専用で確認した。初期 Task Plan と REPLAN の一部は対応付けられたが、3ファイルの全検証分岐と製品経路を判定するには至っていない。固定版の既存試験は参照のみで実行していない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455^{commit}; git rev-parse --verify 81a55d6^{commit}: 両固定 commit を確認。git は一時キャッシュを作成できない警告を出したが、読み取りは成功した。
- 固定版ソースの git show / git grep と既存 parity 資料の rg: 該当箇所と試験ケースを静的に確認。試験実行や DB に対する検証は行っていない。

## Findings

- 報告（未検証）: 【観測・1】TASK_PLAN の旧単独検証と Rust の初期 Plan 変換には入力境界の差がある。旧 supervisor-proposal-validation-core.ts:1031–1108 は重複・自己依存・循環を拒否し、1123–1137 は新規 Plan の外部依存を server reference として収集する。旧 supervisor-proposal-validation.ts:382–398,428–444 が strict 時にこれを呼び、同 core.ts:1383–1400 が参照を検証する。Rust request_initial_plan_graph.rs:169–180 は依存先が提案内に宣言されていなければ None を返し、146–149,214–235 で重複と循環も拒否する。製品入口 request_initial_plan_proof.rs:11–16,88–106 は承認結果の初期 Plan に限定して変換し、失敗を Mismatch とする。旧 tests/unit/awop-04-03-r9-task-plan-proposal-graph.test.ts:89,112,157,211 は新規ノード、重複・自己依存・循環、外部依存の再読取、既存 Plan 更新を検査する。Rust request_initial_plan_graph.rs:280–334 はローカル依存の成功、未宣言依存・重複・自己依存・循環の拒否を検査する。旧ヘルパーと Rust 初期 Plan の結果は同一ではないが、これだけでは初期 Plan 製品要件への違反とは判定できない。外部依存を持つ旧製品入力が初期 Plan で受理可能か、同じ入力の Rust 製品経路の結果が未確認。
- 報告（未検証）: 【観測・2】通常受付の旧契約・参照検証は複数の製品呼出元に分散している。旧 requester-runner-supervisor-result-ingress.ts:240–288 は typed CLARIFYING／DRAFT の Project、Request、版を照合し strict async 検証を呼ぶ。旧 request-intake-result-ingress.ts:391–409 は CONTRACT_DRAFT を組み立て、Transaction 内の Contract と Evidence を参照する。旧 task-workflow-production-continuation.ts:311–335 は REPLAN に現在の Task、Execution、Plan、Generation と confirmed Evidence を渡す。Rust runner_conversation_delivery.rs:43–63 は Protocol の delivery validator を呼び、runner_conversation_contract_draft.rs:58–74,146–162 は Repository と Evidence を検査する。Rust runner_workflow_replan.rs:26–59,94–125,138–157 は REPLAN の context 一致と保存済み confirmed Evidence を照合し、不一致を Rejected とする。旧 tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts:38,71,159,202,226,285,308,333,433 と tests/unit/request-intake-result-ingress.test.ts:133,171 には Project／版、Repository、Evidence、欠落参照、reader、初期解析 Evidence のケースがある。ただし各ケースの同一入力に対する Rust 製品結果と DB 状態は未照合であり、全分岐の同等性や欠陥は確定できない。

## Follow-up

- supervisor-proposal-contract.ts:1091–1115 の parseSupervisorProposal、isSupervisorProposal、hasSupervisorProposalDiscriminator について、旧製品呼出元 conflict/conflict-review-contract.ts:451、conflict/uncertainty-routing-contract.ts:412、persistence/clarifying-question-repository.ts:896–898、persistence/contract-draft/contract-draft-repository.ts:536–539、persistence/task-plan-workflow-admission.ts:96、request/request-plan-control.ts:1821,2175,2210、request/supervisor/requester-runner-supervisor-contract.ts:563–564、workflow/task-workflow-production.ts:166 の各入力と Rust 側経路・結果を個別に追跡する必要がある。特に discriminator 付き不正入力、alias、閉じた object、7種類の payload と plannedImpact の同一入力が未確認。
- supervisor-proposal-validation-core.ts では Project／Request／Contract の独立した版、Repository 範囲、Task／Execution／Plan／Evidence の所属・失効・Generation、Task Group display source の各条件について Rust 側の同一入力、返却値および保存状態が不足している。該当旧分岐は同ファイル:341–480,567–811,879–989,1140–1437。
- supervisor-proposal-validation.ts では不正 snapshot・reader、同期 reader が Promise を返す場合、非同期 reader の失敗、strict と非 strict の入力別結果を、Rust 製品経路または同等の境界で観測する必要がある。旧分岐は同ファイル:65–100,130–357,362–450。旧単独ヘルパーの試験結果だけを製品経路の同等性として扱わない。
- 要件 requirements/03-request-contract.md:197 は初期計画の承認済み仕様照合と Server による検証・Task 作成を要求するが、全対象分岐に関係する要件・ADR・正式 Ticket の照合は未完了。既存 parity の source-units.tsv:478–480 と remaining-assertion-batches.tsv:61–63 も個別の機能比較リンクが未確定と記録している。
