# AWOP-04-11-D3: DONE否定・統合試験

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.9
- 対応AC：AC-02、AC-14
- 親チケット：AWOP-04-11
- 依存：AWOP-04-11-D0、AWOP-04-11-D1、AWOP-04-11-D2
- 所有Repository：`awop-control-plane`

## Write Scope

- `tests/integration/awop-04-11-d3-done-negative-integration.test.ts`

上記のIntegration Testだけを追加する。D0／D1／D2の既存契約を結合し、DONE条件の欠落、Draft／Local統合、Squash／Cherry-pick／Revert、Offline、Evidence偽装の否定経路を検証する。製品ソース、既存契約、Task／Execution永続化、RunnerのGit／Remote実行、Human Gate、Map Change Approval、Baseline、UI／Route、Schema／Migration、汎用Approval Pipelineは変更しない。

## Coordinator開始確認（2026-09-17）

D0、D1、D2を`DONE`へ受入済み。D2で自動確認不能時の候補／必要Evidence、内容一致、Offlineのfail-closed、Confirmation後のDONE条件再確認を固定したため、D3はその契約をD1のDONE判定へ結合する否定系Integration Testに限定する。専用Group Branch `coordination/awop-04-11-20260917`で、依存を確認後に`none`／`control-plane`へDispatchする。

## 目的

DONE条件を一件ずつ欠落させ、Squash、Cherry-pick、Revert、Offline、Evidence偽装を含む否定経路を検証する。

## 対象

- [x] 各DONE条件欠落を試験する
- [x] Squash／Cherry-pick／Revertを試験する
- [x] OfflineとEvidence偽装を試験する
- [x] 強制DONE経路がないことを確認する

## 受け入れ条件

- [x] 条件一件欠落でもREVIEW／WAITINGに留まる
- [x] EvidenceなしDONEと強制DONEを拒否する
- [x] stale Snapshot／Remote不一致をDONEにしない

## 検証

- [x] Workflow契約結合・否定Test

## Coordinator Acceptance（2026-09-17）

Collected `worker-host/worker-1/AWOP-04-11-D3/attempt-01/coordination-report.json` after inspecting the completed report. The single reported Runtime path is within this Ticket's Write Scope. The Coordinator reran the D3 integration test and confirmed 5 tests passed; `npm run typecheck:control-plane-tests`, changed-path ESLint, target-only TypeScript compile, and `git diff --check` also passed. The test binds the D0 content identity, D1 explicit eight-condition DONE predicate, and D2 Integration Confirmation to verify that every missing condition remains in `REVIEW`, Squash／Cherry-pick are content-checked, Revert／missing or forged Evidence／stale Snapshot or Remote are rejected, Offline remains fail-closed, Draft PR waits for the Finalizer gate, and a forced DONE flag is not accepted. No product source, existing contract, persistence, Runner Git／Remote execution, Human Gate, Map／Baseline, UI／Route, schema／migration, or generic Approval Pipeline was changed. The test configuration include follow-up is intentionally outside this Ticket's Write Scope. `_accept AWOP-04-11-D3` is the next lifecycle operation.
