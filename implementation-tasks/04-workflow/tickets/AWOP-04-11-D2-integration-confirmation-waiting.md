# AWOP-04-11-D2: Integration ConfirmationとWAITING

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.9
- 対応AC：AC-02、AC-14
- 親チケット：AWOP-04-11
- 依存：AWOP-04-11-D0、AWOP-04-11-D1、領域09のIntegration Confirmation契約
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/workflow/integration-confirmation-contract.ts`（Remote統合を自動確認できない場合の候補、選択対象、必要Evidence、確認結果、WAITING／再確認のサーバー側契約。既存の`TaskWaitingInfo`を利用し、Map Change Approvalを混在させない）
- `tests/unit/awop-04-11-d2-integration-confirmation-waiting.test.ts`
- `tests/integration/awop-04-11-d2-integration-confirmation-waiting.test.ts`（自動確認不能、候補／Evidence提示、Confirmation後の再確認、Offlineのfail-closed境界）

既存の`src/control-server/task-assignment/task-state-lifecycle.ts`、Finalizer結果Reconcile、Task State Repository、内部API契約は読み取り・利用のみとし、既存のWAITING状態語彙と`INTEGRATION_CONFIRMATION`理由を変更しない。RunnerのGit／Remote実行、実際のTask／Execution永続化、Human Gate、Map Change Approval、Baseline更新、DONE Predicate、画面Component／Route、Schema／Migration、汎用Approval Pipelineは変更しない。ConfirmationはEvidenceが検証できる場合だけ再確認入力を成立させ、OfflineやEvidenceなしの申告からDONEを許可しない。

## Coordinator開始確認（2026-09-17）

AWOP-04-11-D0とD1は`DONE`へ受入済み。領域09の画面Ticket AWOP-09-05は未着手だが、D2の先行Gateは要件09で指定されたIntegration ConfirmationとMap Change Approvalの分離、およびAWOP-04-01で受入済みの`TaskWaitingInfo`／`INTEGRATION_CONFIRMATION`理由・`CONFIRM_INTEGRATION`操作で固定されている。D2では画面実装を取り込まず、後続画面が利用するサーバー側候補／Evidence／WAITING契約を固定する。AWOP-04-10 Group Branchの受入済みHead `0746f0f193af590f4a58cdf66696bb7904310f29`をBaseとする専用Group Branch `coordination/awop-04-11-20260917`のD0／D1差分を保持し、`none`／`control-plane`でworker-1へDispatchする。

## 目的

Remote統合を自動確認できない場合、選択可能な対象と必要Evidenceを持つIntegration Confirmation要求を作りWAITINGへ移す。

## 対象

- [x] 自動確認不能を判定する
- [x] Confirmation対象と必要Evidenceを構造化する
- [x] Runner Offline時はREVIEWに留める
- [x] Confirmation後にDONE条件を再確認する

## 受け入れ条件

- [x] Evidenceなしの申告でDONEにしない
- [x] 自動確認不能時に具体的な選択肢と必要Evidenceを提示する
- [x] Offlineだけで強制DONEへ進めない

## 検証

- [x] Confirmation契約Integration Test

## Coordinator Acceptance（2026-09-17）

Collected `worker-host/worker-1/AWOP-04-11-D2/attempt-01/coordination-report.json` after inspecting the completed report. The three reported Runtime paths are within this Ticket's Write Scope. The Coordinator reran the focused unit／integration suite and confirmed 5 tests passed; full `npm run typecheck`, changed-path ESLint, `npm run check:file-size` (failures=0), and `git diff --check` also passed. The contract presents concrete selectable candidates and required Evidence when automatic confirmation is unavailable, validates target／Snapshot／Remote content identity and confirmed Evidence before rechecking the eight DONE conditions, keeps an Offline Runner in `REVIEW`, and does not mix Map Change Approval or actual Remote／Task persistence into the contract. Confirmation remains a server-side recheck result for the existing lifecycle consumer; no forced DONE transition, Runner Git／Remote execution, schema／migration, UI／Route, or generic Approval Pipeline was added. `_accept AWOP-04-11-D2` is the next lifecycle operation.
