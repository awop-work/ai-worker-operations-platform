# parity-workflow-source-and-installed-runner 実行Summary

- Task: parity-workflow-source-and-installed-runner
- Worker: slot-1
- Attempt: 20e91e4b-7455-45eb-84dc-21373c62aaa5
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:15:50.217Z

## 実行結果

指定された4リビジョンの主要な生成・受領境界を確認した。旧CPの公開受領から初期stage生成、継続stageのOutbox追加、旧Runnerのdispatch、配布Runnerの拒否条件を特定した。一方、公開API入口から各生成関数までの全経路と配布版の全delivery経路は照合できておらず、全数調査の完了とは判定できない。

## 変更Path

- なし

## 検証

- git rev-parse 26d9455 81a55d6（control-plane）、git rev-parse 84ab9b8 f25d5bc（runner）: 4つの指定リビジョンがローカルに存在することを確認。git show、git grepで各リビジョンのソースを読み取り専用で確認した。テストや実機実行は行っていない。

## Findings

- 報告（未検証）: 観測事実：旧CP 26d9455の公開受領系は cli-task-receipt-production.ts と web-self-task-receipt.ts から claimTaskInTransaction を利用する。claim-reservation/claim-reservation-transaction.ts:541-549 は RUNNER_CLI または WEB_SELF_RECEIPT の durable Prisma 受領を Workflow 対象とし、同:646-676 は同一トランザクションで START Outbox を追加し、createTaskWorkflowStartCommand の生成結果を Workflow Evidence に保存する。task-workflow-production-input.ts:152,281 が EXPLORE または IMPLEMENTATION の stage 付き初期 command を生成する。
- 報告（未検証）: 観測事実：旧CPの共通継続生成関数は task-workflow-production-continuation.ts:97-149 の appendStage。VALIDATION は REPOSITORY_COMMAND／node、その他の継続 stage は選択済み codex または claude の AI_CLI として Outbox に追加する。同:412-489 は EXPLORE→SUPERVISION、完了 IMPLEMENTATION→VALIDATION、VALIDATION pass→EVALUATION、失敗など→SUPERVISION を示し、同:499-510 は EVALUATION pass 後の必要な IMPACT_REVIEW を示す。
- 報告（未検証）: 観測事実：旧CP task-transport.ts:904-911,1006-1010,1112-1147 の readClaimRecordResponse／claim は Outbox を claim し、初期 command の Workflow Evidence を payload に投影して digest を再計算する。production-persistence.ts:142-153 の readTaskWorkflowCommand は Evidence と command identity を照合する。
- 報告（未検証）: 段階別の対応表（各行は旧CP生成 → 旧Runner受領 → 配布CP発行 → 配布Runner境界）：
  | stage | 26d9455 と 84ab9b8 | 81a55d6 と f25d5bc |
  |---|---|---|
  | EXPLORE | createTaskWorkflowStartCommand が生成。runner-task-ingress-parsing.ts:700-704 が解析し、runner-task-ingress.ts:747-750 が dispatchTaskWorkflow へ渡す | receipt_workflow_start.rs:144-149,202-205,265-276 の save が生成。installed_vm_task.rs:357-359 の workflow_allowed は false |
  | IMPLEMENTATION | 同 start 関数が生成。旧Runnerは同じ ingress／dispatch を利用 | 同 save が生成。配布Runnerは同じ false 判定 |
  | VALIDATION | appendStage が IMPLEMENTATION の受理結果から生成。旧Runner dispatchTaskWorkflow は REPOSITORY_COMMAND を要求 | runner_workflow_implementation.rs:256-289 の verifier_parameters と handoff が生成。配布Runnerは同じ false 判定 |
  | EVALUATION | appendStage が成功した VALIDATION の受理結果から生成。旧Runnerは AI_CLI の dispatch | runner_workflow_explore_continuation.rs:390-416,430-443 の next_workflow と append_ai_command が生成。配布Runnerは同じ false 判定 |
  | SUPERVISION | appendStage が EXPLORE review、worker proposal、replan、impact review 等で生成。旧Runnerは AI_CLI の dispatch | runner_workflow_explore_continuation.rs:353-365,369-416,430-443 の next_supervision／next_workflow と append_ai_command が生成。配布Runnerは同じ false 判定 |
- 報告（未検証）: 観測事実：旧Runner 84ab9b8 の task-workflow-dispatch.ts:24-63 は Host が必要で、VALIDATION と REPOSITORY_COMMAND の対応を検査する。AI_CLI は codex／claude に限定し、claude は IMPLEMENTATION 以外で拒否する。Host の prepare 後に TaskExecutionBoundary.execute を呼び、実行後の構造化 Workflow result と現在性を検証する。これはソース上の実行可能経路であり、旧実機で AI CLI が成功した証拠ではない。
- 報告（未検証）: 観測事実：配布Runner f25d5bc の runtime/commands.rs:541-548 は host.workflow_allowed を execution ingress の validator に渡す。execution/ingress.rs:421-450 は Workflow が存在し validator が拒否した場合、journal access や work callback より前に InvalidTask を返す。installed_vm_task.rs:267,357-359 の InstalledVmTask 実装は全 Workflow に false を返す。workflow/dispatch.rs に stage 実行の実装が存在することだけでは、この installed host の受領経路がそこに到達する根拠にはならない。
- 報告（未検証）: 未解決：旧CPの公開HTTP入口と受領サービスの全呼び出し連鎖、配布CPの各 stage の Outbox insertion から HTTP delivery まで、および installed host の最上位 composition を指定版で最後まで照合していない。各 stage の記載は確認した生成・拒否箇所に限定される。

## Follow-up

- 指定された読み取り範囲内で公開ルート、配布CPの Outbox claim／payload projection、installed host の composition を追跡し、各 stage の到達条件を補完する。
