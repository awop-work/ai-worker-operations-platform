# AWOP-04-10-D1: Push・PR冪等結果とReconcile

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.7、`requirements/09-interface-and-artifacts.md` 15.1
- 対応AC：AC-13、20.1共通安全確認
- 親チケット：AWOP-04-10
- 依存：AWOP-04-10-D0
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/workflow/finalizer/`（D0のPush／Draft PR順序契約を利用し、同一Operationの保存済み結果、異内容拒否、結果喪失時のRemote Branch／PR照合要求、WAITING分類だけを扱う）
- `tests/integration/awop-04-10-d1-finalizer-idempotent-reconcile.test.ts`

上記Pathだけを変更する。Git／GitHub CLI process、Remote接続、Operation Journal、Schema／Migration、画面、Ticket状態は変更しない。実状態の照合Portは既存契約または後続のRunner契約へ委譲し、結果を推測して外部操作を再実行しない。

## 目的

同一Operationの保存済み結果を再利用し、結果喪失時はRemote Branch／PR実状態を照合して外部操作の重複を防ぐ。

## 対象

- [x] 同一ID／同一内容の保存済み結果を返す
- [x] 同一ID／異内容を拒否する
- [x] 結果喪失時にRemote Branch／PR照合要求を出す
- [x] Remote更新・認証ErrorをWAITING理由へする

## 受け入れ条件

- [x] 再送で外部Git操作を繰り返さない
- [x] 異内容Operationを拒否する
- [x] 実状態確認前に結果を推測しない

## 検証

- [x] 重複、異内容、結果喪失Integration Test

## Coordinator開始確認（2026-09-17）

AWOP-04-10-D0を`DONE`へ受入し、D0の順序付きPush／Draft PR Command契約とB-05設定を確認した。D1は同じGroup Branch `coordination/awop-04-10-20260917`で、実操作を追加せず結果照合・冪等判定・WAITING分類を実装する。D1を`READY`へ昇格し、`none`／`control-plane`でworker-1へDispatchする。

## Coordinator Acceptance（2026-09-17）

Collected `worker-host/worker-1/AWOP-04-10-D1/attempt-01/coordination-report.json` after inspecting the completed report. The three reported Runtime paths are within this Ticket's Write Scope. The Coordinator reran the D0／D1／Snapshot Guard focused suite and confirmed 25 tests passed; changed-path ESLint and `git diff --check` passed. The D1 reconciler reuses saved Push／Draft PR Results, rejects same-Operation different content, requests explicit Remote Branch／PR reconciliation after lost notification, classifies Remote updates and authentication failures as WAITING, and prevents external retries. No Git／GitHub CLI process, Remote connection, Operation Journal, Schema／Migration, UI, or generic Pipeline Engine was added. Repository-wide Control Plane typecheck remains affected only by pre-existing Prisma/generated-model diagnostics, with no diagnostics for the D1 paths. `_accept AWOP-04-10-D1` completed successfully; the formal Ticket is `DONE`.
