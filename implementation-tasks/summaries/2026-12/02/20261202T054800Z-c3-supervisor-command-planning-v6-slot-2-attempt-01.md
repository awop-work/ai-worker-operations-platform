# c3-supervisor-command-planning-v6 実行Summary

- Task: c3-supervisor-command-planning-v6
- Worker: slot-2
- Attempt: be5376c8-5d9a-4f0f-a8c0-1c487c54e6b4
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T05:48:00.382Z

## 実行結果

旧Control Plane 26d9455の8機能について通常呼出元と配布Rust 81a55d6の対応箇所を照合し、既存実測の差と未確定範囲を分けた。コマンド登録だけを保存成功とは判定していない。

## 変更Path

- なし

## 検証

- git show / git grep および指定parity資料の読み取り: 指定版のソースと既存実測を確認。制約に従いDB、ネットワーク、コンテナ、試験は起動していない。

## Findings

- 報告（未検証）: 【startRequest】旧通常呼出元はCLIの src/control-server/runner-transport/request-cli-conversation.ts:308。Webの依頼作成は同メソッドの存在を検査するが、実際は src/app/api/projects/[projectId]/requests/route-implementation.ts:774,783 で空の依頼を直接作る。RustのCLI対応は crates/awop-control-plane/src/runner_conversation_context.rs:326 → request_conversation_cli_write.rs:96,110,137 で、依頼行と初回会話を扱う。Webの登録確認だけを呼出しや保存の証拠にはできない。
- 報告（未検証）: 【appendMessage】旧Webは src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts:246、CLIは request-cli-conversation.ts:397、startRequest内部も request-plan-control.ts:1679 から呼ぶ。Rustはブラウザーの request_conversation_write.rs:288,318,565 とCLIの request_conversation_cli_write.rs:145,235,246。既存実測 request-intake-delivery-handover.tsv は受付結果の初回適用・再送を記録するが、全メッセージ条件の同等性を示すものではない。
- 報告（未検証）: 【approve】旧Webは approval/route-implementation.ts:165、CLIは request-cli-conversation.ts:378。Rustは request_approval.rs:49,137,236 とCLI承認経路。approved-contract-handover.md の既存実測では両版ともWeb承認POSTとRunner claimが200だった。一方、RustのRunner向け契約応答では repositoryAssessments が欠落し、両Runnerが照合を拒否した。同じ資料は有効な初回計画案を直接配送した場合と、この通常経路の障害を区別している。
- 報告（未検証）: 【createInitialTaskPlan】旧通常経路は request-production-composition.ts:816 → request-plan-control.ts:2279,2643 の会話結果受付内。acceptSupervisorResultとreviewTaskPlanからも内部呼出しがあるが、それらの通常製品呼出元は対象src検索で見つからなかった。Rustは runner_conversation_delivery.rs:329–337 → request_initial_plan_store.rs:29,49,268 で計画・グループ・タスクを保存しキューへ登録する。initial-plan-task-group-display.md の実測では両版とも計画等を作成したが、Rustはグループ表示名の行を保存せず、画面にIDが表示された。
- 報告（未検証）: 【readTaskPlan】旧Webは plan/route-implementation.ts:129、CLIは request-cli-conversation.ts:335,387。Rustは browser_requests.rs:629 → request_plan_read.rs:212,251。task-plan-review.md と task-plan-read.tsv の既存GET比較34条件ではHTTPステータスと本文全体が一致した。これは計画作成や永続層の全分岐の一致を意味しない。
- 報告（未検証）: 【requestPlanRevision】旧Webは plan/route-implementation.ts:204、仕様競合経由は src/control-server/conflict/specification-conflict-production-adapters.ts:282。RustのWebは browser_requests.rs:636 → request_plan_revision.rs:60,141,156。task-plan-review.md と task-plan-revision.tsv の既存実測では整数の版番号で両版がPLAN_REVISION_REQUESTを1件保存し、版をまたぐ再送もREPLAYだった。2.0や2e0は旧版が保存、Rustは400で保存しなかった。仕様競合経由の同等性はこの実測からは確定できない。
- 報告（未検証）: 【reviewTaskPlan】旧実装は request-plan-control.ts:2191,2270 で認可後に計画受理または再承認を扱うが、26d9455のsrc全体で同メソッドの製品呼出しは見つからず、tests/unit/awop-09-21-c2-request-plan-control.test.ts:282 に直接呼出しがある。公開plan reviewルートは上記requestPlanRevisionを呼ぶため、両者を同一視しない。Rustでこの未使用メソッド自体に対応する通常操作は確認できない。
- 報告（未検証）: 【acceptConversationResult】旧製品呼出元は request-production-composition.ts:816、実装は request-plan-control.ts:2279。Rustは runner_conversation_delivery.rs:43,92,191,350 で受付と結果記録を行い、初回計画以外の保存済み計画結果は同:132,153,302 で既存計画を検証する。旧版も request-plan-control.ts:2649–2681 で既存計画を照合して結果を保存する。request-intake-delivery-handover.tsv は受付結果の適用・重複を実測済みだが、PLAN_REVISION_RESULTの通常発行から結果保存までの実測は今回確認できていない。
- 報告（未検証）: 【追加の既存実測】approved-contract-handover.md では有効な初回計画案の直接配送と切替をまたぐ再送を8通りで比較し、初回は全てACCEPTED、同一結果の再送はDUPLICATEで保存行が変化しなかった。runner-conversation-result-replay.md では受付の保存済み成功結果11条件について、Rust Runnerが再送前にInvalidとなる差を報告している。これはControl Planeの直接配送試験とは別の条件である。

## Follow-up

- PLAN_REVISION_RESULTの通常発行から結果保存まで、および仕様競合からの修正依頼は、既存実測を特定できていないため同等性未確定。
