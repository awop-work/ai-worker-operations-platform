# AWOP-09-02-C2: Git結果通知喪失とReconcile

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 15.1
- 対応AC：AC-08、AC-13、AC-17、20.1
- 親チケット：AWOP-09-02
- 依存：AWOP-09-02-C0、AWOP-09-02-C1

## Write Scope

- `operation-journal.ts`：Git外部操作の保存済みResultと通知状態を、再実行せず再送へ収束させる最小変更
- `operation-journal-contract.ts`：上記のdurable通知状態遷移に必要な入力検証だけ
- `reconnect-reconcile.ts`：未確認Git外部操作を一般Command再実行候補から分離し、Operation単位の実状態観測と結果再送へ接続する
- `transport-session.ts`：既存`sendGitOperationReport`をReconcile経路へ接続するために必要な最小変更だけ
- `git-operation-reconcile.ts`：責務を既存Moduleへ閉じられない場合に限る新規Module
- `tests/unit/awop-09-02-git-notification-reconcile.test.ts`
- `tests/integration/awop-09-02-git-notification-reconcile.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-02-C2/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の`git-operation-report`、Versioned Envelope、Operation ID、Operation Journal、Reconnect Portを再利用する。`awop-protocol`、Control Plane、Git操作実行本体、GitHub認証、外部Queue、Prisma Schema／Migration、Package、既存Ticket状態、親Ticket、`implementation-tasks/README.md`、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。追加Pathまたは別Repositoryの変更が必要な場合は実装を広げず、必要範囲と理由を`partial` ReportでCoordinatorへ返す。

## Start Gate（2026-09-11）

- Canonical Group：`AWOP-09-02`
- Integration target：`awop-runner:main`（開始Base `e8faf23710acacf6e4c8a3a81febcc97529bddd6`）
- Group Branch：`coordination/awop-03-03-04-01-09-02`、所有者はCoordinator
- Group Worktree：Agent Tooling管理の`runner` Session Worktree
- 依存確認：AWOP-09-02-C0、AWOP-09-02-C1、AWOP-05-06、AWOP-05-09は実差分と局所Validationを確認して`DONE`
- 契約確認：`awop-protocol`にはOperation IDを含むVersioned Envelopeと`git-operation-report` kindが存在し、C2固有のProtocol変更は不要
- 競合確認：`awop-runner:main`はcleanで、同時進行中のRunner Ticketはなく、上記Write Scopeと重複する`IN_PROGRESS`／`BLOCKED` Ticketはない

## 目的

Git外部操作の結果通知が失われた場合、同じ操作を無条件に再送せず実状態照合へ切り替える。

## 対象

- [x] Git操作を一般Command再送から区別する
- [x] 結果通知喪失時にReconcile対象へ移す
- [x] 観測結果をOperationへ関連付ける
- [x] 保存済みResultを同じOperation IDで再送し、送信成功後だけ通知済み状態をdurableに更新する

## 受け入れ条件

- [x] Git通知喪失時に外部操作を無条件再実行しない
- [x] 実状態確認前に成功／失敗を確定しない
- [x] Reconcile結果を元Operationへ結び付けられる
- [x] 再送失敗時は未通知状態を維持し、再接続後に再照合できる

## 検証

- [x] Git結果通知喪失Reconcile Test
- [x] 実状態一致／不一致、通知成功／失敗、再起動後再試行の否定Test
- [x] `npm run typecheck`、対象Test、対象PathのESLint、`git diff --check`

## Coordinator Acceptance（2026-09-11、Attempt 2）

Attempt 2のReport、Summary、Runner実差分を突合した。Git外部操作を一般Command／Testの再実行候補から分離し、実状態が保存済みResultと一致した場合だけ、元OperationのOperation ID、Payload Digest、Execution IDを保ったVersioned Envelopeを現在Sessionから既存`RunnerTransportSession.sendGitOperationReport`へ送信する。送信成功後だけOperation Journalの通知状態を`NOTIFIED`へdurable更新し、観測不一致、未確認、送信失敗、通知状態保存失敗では外部操作を再実行せず`NOT_NOTIFIED`を維持することを確認した。

Coordinatorが同一Runner Snapshotで`npm run typecheck`、Runner全Unit Test 265件、実Transport Sessionの認可／parse境界を通すC2 Integration Test 1件、`git diff --check`を再実行し、すべて成功した。RepositoryにESLint scriptはなく、Write Scope外のRuntime差分と互換aliasはない。
