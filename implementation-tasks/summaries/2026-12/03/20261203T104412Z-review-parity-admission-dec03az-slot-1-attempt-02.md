# review-parity-admission-dec03az 実行Summary

- Task: review-parity-admission-dec03az
- Worker: slot-1
- Attempt: 5daf011a-fc7b-4732-8a2e-58676ea67585
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T10:44:12.342Z

## 実行結果

指定された6パスについて、旧26d9455の製品呼出元、Rust 81a55d6の対応する製品経路、既存の実測行と残る条件を照合した。既存比較の結果は比較された境界に限られ、各旧モジュール全体の等価性を意味しない。

## 変更Path

- なし

## 検証

- ローカルGitの26d9455と81a55d6、およびdocs/migrations/rust/2026-11-30-parityの既存記録を読み取り: 両Commitを確認。製品テストの追加実行は依頼されていないため行っていない。

## Findings

- 報告（未検証）: src/control-server/request/supervisor/supervisor-proposal-validation-core.ts｜旧呼出元: supervisor-proposal-validation.ts:362,408を経由し、通常会話のrequest-intake-result-ingress.ts:391–393やworkflow/task-workflow-production-continuation.ts:323から呼ばれる。Rust対応: 通常の初期計画ではrunner_conversation_delivery.rs:329–337からrequest_initial_plan_proof.rsとrequest_initial_plan_graph.rsに進むが、旧汎用検証器全体との一対一対応は未確定。実測: docs/migrations/rust/2026-11-30-parity/initial-plan-graph-inputs.tsv:33のgraph-unknownは両版が拒否し、タスクと依存辺は0件。残る条件: 通常の草案・再計画の参照検査は部分照合で、旧汎用検証器が外部タスクを照会できること自体と初期計画の製品経路の制約は区別する。
- 報告（未検証）: src/control-server/request/supervisor/supervisor-proposal-validation.ts｜旧呼出元: request-intake-result-ingress.ts:391–393の通常草案結果とtask-workflow-production-continuation.ts:323のWorkflow結果。Rust対応: runner_conversation_delivery.rs:329–337の初期計画検証・保存、および通常会話結果の処理に分散し、旧API全体の対応は未確定。実測: docs/migrations/rust/2026-11-30-parity/request-intake-oracle-results.tsv:11では既存CONTRACT_DRAFTと保存内容が一致する条件で両版delivery 200 ACCEPTED、同表:6ではMap証拠削除後に両版409だがコードが異なる。残る条件: これらはHTTP経路のケースであり、全提案種別・参照検査の網羅比較ではない。
- 報告（未検証）: src/control-server/request/supervisor/supervisor-proposal-contract.ts｜旧呼出元: 通常計画のrequest-plan-control.ts:1821、task-plan-workflow-admission.ts:96、通常Workflowのtask-workflow-production.ts:166がparseSupervisorProposalを使用する。Rust対応: runner_conversation_delivery.rs:265,329–337とrequest_initial_plan_graph.rsの通常会話・初期計画処理で対応するが、旧Supervisor固有の全契約の受領入口は確認されていない。実測: docs/migrations/rust/2026-11-30-parity/supervisor-conversation-contracts.tsv:2–5では旧SupervisorのCLARIFY命令と記載の結果をRust通常会話パーサーが拒否。残る条件: この表はパーサー比較であり通常会話の全契約や保存結果を証明しない。通常命令・結果と旧Supervisor固有形式の区別はsupervisor-and-browser-inputs.mdを参照。
- 報告（未検証）: src/control-server/persistence/task-plan-workflow-admission.ts｜旧呼出元: request-production-composition.ts:101から構成され、task-plan-repository-storage.ts:1087,1352がadmitPersistedTaskPlanを呼ぶ。Rust対応: runner_conversation_delivery.rs:329–337からrequest_initial_plan_store.rs:188–259のキュー予約とrequest_initial_plan_conflict.rsに接続。実測: docs/migrations/rust/2026-11-30-parity/initial-plan-admission-cases.tsv:6–7では上限4の下で調査4件は両版受理、5件は両版拒否し保存0件。同資料admission-and-recovery-locks.tsv:4–5では世代行の競合中に旧は待機、Rustは55P03。残る条件: 2つの異なる計画の同時配送時の最終HTTP・保存状態はこのロック比較では未測定。
- 報告（未検証）: src/control-server/task-assignment/runner-selection/runner-selection.ts｜旧呼出元: task-assignment/claim-reservation/claim-reservation-transaction.tsとqueue/queue-repository.tsなどの受領・選択経路。Rust対応: runner_task_receipt.rs:251–285,361–370のRunner状態・実行枠とeligibility判定は関連部分であり、旧選択・binding全体に一対一対応するとは未確定。実測: docs/migrations/rust/2026-11-30-parity/queue-receipt-counts.tsv:2,5では空の対照と現行世代のACTIVE Claimを含む条件で集計・枠・受領判定の差0。queue-admission-and-slots.mdは572のDB状態と6,292の受領判定を記録する。残る条件: 実測は件数・枠・受付判定であり、候補全体の選択、binding、並行更新の等価性は示さない。
- 報告（未検証）: src/control-server/task-assignment/queue/queue-repository-operations.ts｜旧呼出元: queue-repository.ts:1446–1448がprepareEnqueueとpersistEnqueueを呼び、計画受付からキュー投入される。Rust対応: runner_conversation_delivery.rs:335からrequest_initial_plan_store.rs:188–255の計画単位のキュー予約へ進む。実測: docs/migrations/rust/2026-11-30-parity/admission-and-recovery-locks.tsv:4–5で旧投入SQLは世代ロック解放まで待機、Rust予約SQLはNOWAITで55P03。同資料initial-plan-admission-cases.tsv:6–7では4件受理、5件拒否時のキュー件数が一致。残る条件: この比較は投入・予約の一部に限り、旧のrequeue、回復、handoffや異なる計画の同時配送後の最終状態を網羅しない。

## Follow-up

- なし
