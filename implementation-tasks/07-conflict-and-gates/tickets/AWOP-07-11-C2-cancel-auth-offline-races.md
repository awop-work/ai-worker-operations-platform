# AWOP-07-11-C2: Cancel認可・Offline・競争試験

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節12.5、[13 Decisions](../../../requirements/13-decisions.md) B-03
- 対応AC：AC-08、AC-18
- 親チケット：AWOP-07-11
- 依存：AWOP-07-11-C0、AWOP-07-11-C1、B-03

## Write Scope

- `src/control-server/task-assignment/cancel-audit-boundary.ts`（新規。C0で確定した操作者・Project Context・Task／Execution境界とCancel理由・日時を、既存Audit Append Portの`CANCEL`イベントへ安全なscalar metadataとして写像する副作用境界。Raw payload、Credential、絶対Pathは扱わず、Cancel mutationと同一Transactionでappendできる形だけを定義する）
- `src/control-server/task-assignment/cancel-offline-race-recovery.ts`（新規。C0のCancel／Execution access decision、C1のReview result、既存Runner B-03のcleanup observationを入力として、中央Claim／Lease解放、Offline時のqueue非待機、旧process停止要求、stale Result／再開拒否、同時Cancelの一度だけの終端適用、`PAUSED`／`CANCEL_CLEANUP_FAILED`／手動再試行／`AVAILABLE` gateを副作用なしで判定する境界。Runnerのprocess操作・Queue永続化は実装しない）
- `src/control-server/task-assignment/cancel-state-machine.ts`（C0の認可・状態・Execution無効化を変更せず、C2のAudit入力とoffline／race判定を既存Transactionへ渡す最小接続だけ）
- `src/control-server/task-assignment/task-state-repository.ts`（上記Audit Append Portを既存Cancel mutationへ同一Transactionで接続する最小変更だけ。一般Task transition、Schema／Migration、公開Endpointは変更しない）
- `tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts`（認可再確認、Project／Version境界、Offline非待機、late Result／再開拒否、同時Cancelのidempotent終端、B-03固定値とAvailability gate、Audit redactionを確認するUnit／障害Testだけ）
- `tests/integration/awop-07-11-c2-cancel-auth-offline-races.test.ts`（専用`awop_test`でCancel Auditのactor／日時／理由、同一Project／Versionのrace、Claim／Lease／Task終端と重複終端なしを確認するDB Integrationだけ。B-03のRunner実装自体は既存Runner Testを検証証拠として再利用する）
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-11-C2/`（Host回収が生成する本Ticket用Summaryだけ）

既存C0／C1の意味を変更せず、既存Audit contract／Ingress／Store、Task／Execution／Claim／Lease／Queue Schema、既存Runner B-03、既存Task／Result／Artifact／Resume／Finalizer／Git境界、Remote操作、UI／API、Protocol、Prisma Schema／Migration、既存Test、`package.json`、共有設定、Ticket status、README、`EXECUTION_ORDER.md`、mainは変更しない。既存のProject Context／認証・認可とAudit Append Portを迂回せず、新しいQueue待機、Runner process制御、Remote／Worktree操作、Human Gate、公開Endpoint、追加Schema／Migrationが必要になった場合は実装を広げずCoordinatorへ返す。

## Coordinator開始ゲート（2026-09-17）

- 親Groupは`AWOP-07-11`、所有Repositoryは`awop-control-plane`、統合先は`main`、Group Branchは`coordination/awop-07-11-parent-20260917`。C0はCommit `64e8a0d`、C1はCommit `c0c0910`として同一Group Snapshotへ統合済みで、両Ticketを`DONE`として受入済みである。
- B-03 Revision 1は`requirements/13-decisions.md`で承認済み、Runner側の4 attempt・5秒固定間隔・`PAUSED`／`CANCEL_CLEANUP_FAILED`・手動再試行・stale再開拒否は`AWOP-05-09-C2`で`DONE`として受入済みである。C2はその結果をControl Planeの中央処理と結合して検証し、Runner sourceへ変更を戻さない。
- C2のWrite Scope、専用DB／認可／Race Validation、C0／C1との非重複を確認した。親Ticketは`IN_PROGRESS`のまま、C2を`READY`へ昇格してWorker-1へ`none`／`control-plane`でDispatchする。

## Coordinator Dispatch記録（2026-09-17）

- C2を`READY`へ昇格後、`none`／`control-plane`でWorker-1のattempt-01へDispatchした。Worker HostのDB結果はRuntime RootのReportで回収し、専用`awop_test`のDB／Race ValidationはCoordinatorが同一Group Snapshotで確認する。C2受入と親完了確認までPRは作成しない。

## 目的

Offline、停止ACK喪失、late Result、同時Cancelを再現し、中央Queueを無期限に待機させずstale更新を拒否する。

## 対象

- [x] Cancel認可とAuditを検証する
- [x] Offline Runner時の中央処理を検証する
- [x] 停止ACK喪失、late Result、同時Cancelを試験する
- [x] 再接続時に旧process終了を要求する
- [x] 再接続後ローカル整理の4 attempt、5秒固定間隔、`PAUSED`、`CANCEL_CLEANUP_FAILED`、手動再試行を試験する

## 受け入れ条件

- [x] Offlineでも中央Queueを無期限待機させない
- [x] late Resultで状態を進めない
- [x] 同時Cancelで終端を重複適用しない
- [x] Cancel済みTaskを全段階完了前に`AVAILABLE`へ戻さず、新しいTask受領とTask再開を拒否する

## 検証

- [x] Offline／Race障害Test

## Coordinator Review／再Dispatch記録（2026-09-17）

- attempt-01を`REVIEW / partial`として回収した。6 Pathの実装、型検査、Lint、schema validate、Compile、Unit 18件は確認できたが、専用`awop_test`の2ケースがskipとなり、DB／Race Evidenceが未充足だった。
- Coordinatorは同一Group Snapshotで専用`awop_test`を再実行し、両ケースが`restoreGeneration`のPrisma `bigint`を共有Parserへ直接渡す`CANCEL_STATE_MACHINE_INVARIANT_VIOLATION`で失敗することを確認した。外部Blockではないため、Ticketを`IN_PROGRESS`のままattempt-02へ修正依頼した。
- attempt-02を`REVIEW / partial`として回収した。`restoreGeneration`を非負かつ`MAX_SAFE_INTEGER`以内でnumberへ変換する修正、Unit 7/7、型検査、Lint、schema validate、diff checkを確認したが、Worker Hostから専用DBへ接続できず、実DB EvidenceはCoordinatorで再実行することにした。
- Coordinatorは修正済み同一Group Snapshotで専用`awop_test`のC2 Integration 2/2（skipなし）を確認した。Auditのactor／日時／理由、Project／Version race、Claim／Lease／Executionの単一終端、Audit Append失敗時のCancel mutation rollbackを確認し、製品差分を広げずattempt-03へ最終静的確認を再Dispatchした。
- attempt-03を`REVIEW / completed`として回収した。Workerの6 PathがWrite Scope内で、Unit 7/7、Compile、型検査、Lint、schema validate、diff check、およびCoordinator DB 2/2（skipなし）を満たすことを確認した。
