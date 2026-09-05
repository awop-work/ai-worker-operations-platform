# AWOP-05-09-C3: Checkpoint・停止・再開障害試験

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6、[13 Decisions](../../../requirements/13-decisions.md) B-03
- 対応AC：AC-07、AC-08、AC-17、AC-18
- 親チケット：AWOP-05-09
- 依存：AWOP-05-09-C0、AWOP-05-09-C1、AWOP-05-09-C2、B-03

## Write Scope

- `tests/integration/awop-05-09-recovery-fault-injection.test.ts`（新規）
- `implementation-tasks/summaries/AWOP-05-09-C3/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/local-runner/checkpoint.ts`、`src/local-runner/heartbeat-lease.ts`、`src/local-runner/runner-task-ingress.ts`、`src/local-runner/reconnect-reconcile.ts`と既存C0〜C2 Testはread-onlyの契約として利用する。Production Source、Host bootstrap、Server API／Schema、Package、共有tsconfig、既存Test、Ticket status、親Ticket、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。既存Portでは安全な障害注入を表現できない場合はSourceへTest専用分岐を追加せず、必要最小Pathと理由をpartial ReportでCoordinatorへ返す。

## Start Gate（2026-09-06）

- Group：AWOP-05-09
- Integration target：`main`
- Group Branch：`awop-05-09-recovery`
- Base Snapshot：C0〜C2受入済みCommit `c75a40c`
- 依存確認：AWOP-05-09-C0、C1、C2は実差分、Acceptance Criteria、局所ValidationをCoordinatorが確認して`DONE`。B-03 Revision 1は`requirements/13-decisions.md`で確定済み。
- 競合確認：同時進行Ticketはなく、上記Write Scopeと重複する`IN_PROGRESS`／`BLOCKED` Ticketはない。

## 目的

Checkpoint破損、Runner停止、通知喪失、Offline中Cancelを注入し、安全な停止・WAITING・再開判定を確認する。

## 対象

- [ ] 部分書込み、disk full、Runner killを再現する
- [ ] TERM無視と通知喪失を再現する
- [ ] Offline中Cancelを再現する
- [ ] 不明なGit状態と壊れたCheckpointの復旧手順を確認する
- [ ] Cancel済みTaskの再接続後整理について、4 attempt、5秒固定間隔、`PAUSED`、`CANCEL_CLEANUP_FAILED`、手動再試行を再現する

## 受け入れ条件

- [ ] 破損Checkpointから自動再開しない
- [ ] Offline中Cancel後にTaskを再開しない
- [ ] 不明状態ではWAITING理由と復旧手順を返す
- [ ] 整理上限後もRunner接続とHeartbeatを維持し、新しいTask受領と`AVAILABLE`遷移を拒否する

## 検証

- [ ] 障害注入Integration Test
