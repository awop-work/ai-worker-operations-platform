# AWOP-04-12-D1: Controller再起動・Snapshot・Finalizer障害試験

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.1〜7.9、`requirements/10-deployment-and-quality.md` 18.2〜18.3
- 対応AC：AC-08、AC-13、AC-14、AC-17
- 親チケット：AWOP-04-12
- 依存：AWOP-04-12-D0
- 所有Repository：`awop-control-plane`

## Write Scope

- `tests/integration/awop-04-12/`（D1専用。既存のWorkflow／DB並行Harness、Mock Runner、Mock Remoteを再利用し、Controller再起動、検証後変更、Commit／Push／PR通知喪失、Remote Head移動を検証する）

上記Directory内のD1専用Integration Testだけを変更する。製品Source、既存Workflow Contract、Task／Execution永続化、Schema／Migration、Runner本体、Git／Remote実操作、API、UI、Human Gate、Map／Baseline、D0／D2のTest、Ticket状態は変更しない。専用Test Frameworkは追加しない。

## 目的

Controller再起動、検証後変更、Commit／Push／PR通知喪失、Remote Head移動を再現し再実行安全性を確認する。

## 対象

- [x] Controller再起動と未完了Commandを再現する
- [x] Code／Contract／Verified Impact変更を再現する
- [x] Commit／Push／PR通知喪失を再現する
- [x] Remote Head移動とSnapshot不一致を再現する

## 受け入れ条件

- [x] 通知喪失時に外部操作を無条件再実行しない
- [x] 検証対象変更後にFinalizerへ進めない
- [x] Remote不一致を成功扱いしない

## 検証

- [x] Mock Runner／Remote障害注入Test（4ケース、26/26 assertion、Skip 0）

## Coordinator Acceptance（2026-09-17、Attempt 1）

`worker-host/worker-1/AWOP-04-12-D1/attempt-01/coordination-report.json`を確認して`_collect AWOP-04-12-D1`を実行した。変更は`tests/integration/awop-04-12/finalizer-restart-snapshot-faults.test.ts`だけで、D1のWrite Scope内に収まっている。WorkerのControl-plane test typecheck／build、Focused ESLint、`git diff --check`は成功し、Focused Finalizer Testは26/26、Skip 0で成功した。Controller再起動、Commit／Push／Draft PR通知喪失、Remote Head移動、Snapshot変更後のFinalizer停止を確認できたため、対象と受け入れ条件を満たす。`_accept AWOP-04-12-D1`を実行する。
