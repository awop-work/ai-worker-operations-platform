# AWOP-05-09-C3: Checkpoint・停止・再開障害試験

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6、[13 Decisions](../../../requirements/13-decisions.md) B-03
- 対応AC：AC-07、AC-08、AC-17、AC-18
- 親チケット：AWOP-05-09
- 依存：AWOP-05-09-C0、AWOP-05-09-C1、AWOP-05-09-C2、B-03

## Write Scope

- `tests/integration/awop-05-09-recovery-fault-injection.test.ts`（新規）
- `src/local-runner/reconnect-reconcile.ts`（WAITING理由に対応する安全な復旧手順契約の追加だけ）
- `tests/unit/awop-05-09-reconnect-reconcile.test.ts`（復旧手順契約の回帰確認だけ）
- `tests/integration/awop-05-09-reconnect-reconcile.test.ts`（復旧手順契約の結合確認だけ）
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-09-C3/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/local-runner/checkpoint.ts`、`src/local-runner/heartbeat-lease.ts`、`src/local-runner/runner-task-ingress.ts`と上記以外の既存C0〜C2 Testはread-onlyの契約として利用する。復旧手順追加以外のProduction挙動、Host bootstrap、Server API／Schema、Package、共有tsconfig、Ticket status、親Ticket、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。SourceへTest専用分岐を追加しない。追加Pathが必要な場合は実装を広げず、必要最小Pathと理由をpartial ReportでCoordinatorへ返す。

## Start Gate（2026-09-06）

- Group：AWOP-05-09
- Integration target：`main`
- Group Branch：`awop-05-09-recovery`
- Base Snapshot：C0〜C2受入済みCommit `c75a40c`
- 依存確認：AWOP-05-09-C0、C1、C2は実差分、Acceptance Criteria、局所ValidationをCoordinatorが確認して`DONE`。B-03 Revision 1は`requirements/13-decisions.md`で確定済み。
- 競合確認：同時進行Ticketはなく、上記Write Scopeと重複する`IN_PROGRESS`／`BLOCKED` Ticketはない。

## Coordinator変更要求（attempt-02）

- Checksum破損と不明Gitを`WAITING`へするだけでなく、外部表示可能な有限の復旧手順を結果へ含め、Unit／Integration／C3障害注入Testで具体的に確認する。
- Offline Cancel整理中・上限後の許可操作はHeartbeat、状態表示、手動再試行に限定する。C3 Testで旧TaskのLease更新を継続させず、Heartbeat継続、Task receipt拒否、`AVAILABLE`拒否をそれぞれ確認する。
- TERM無視後のSIGKILLは既存Testで確認できている。Runner killは、その停止後に旧processが消滅し、安全なCheckpoint／照合なしに再開しないことまで既存Portで確認する。

## 目的

Checkpoint破損、Runner停止、通知喪失、Offline中Cancelを注入し、安全な停止・WAITING・再開判定を確認する。

## 対象

- [x] 部分書込み、disk full、Runner killを再現する
- [x] TERM無視と通知喪失を再現する
- [x] Offline中Cancelを再現する
- [x] 不明なGit状態と壊れたCheckpointの復旧手順を確認する
- [x] Cancel済みTaskの再接続後整理について、4 attempt、5秒固定間隔、`PAUSED`、`CANCEL_CLEANUP_FAILED`、手動再試行を再現する

## 受け入れ条件

- [x] 破損Checkpointから自動再開しない
- [x] Offline中Cancel後にTaskを再開しない
- [x] 不明状態ではWAITING理由と復旧手順を返す
- [x] 整理上限後もRunner接続とHeartbeatを維持し、新しいTask受領と`AVAILABLE`遷移を拒否する

## 検証

- [x] 障害注入Integration Test
- [x] Group統合Typecheck：C3が変更したTest fixtureを含む`npm run typecheck:spikes`

## Coordinator Review（attempt-03）

- Checkpoint checksum破損と不明Git状態が自動再開せず、有限かつ外部表示可能な復旧手順を伴う`WAITING`を返すことを差分とUnit／Integration Testで確認した。復旧手順にはPath、Raw Log、入力値を含めない。
- Runner killではSIGKILL後のprocess消滅を確認し、安全なCheckpoint／Git照合を満たさない再接続が`GIT_STATE_MISMATCH`の`WAITING`となり、Executionを作成しないことを確認した。
- Offline中Cancelでは再接続時のSession更新で旧Task Leaseを破棄し、整理上限後も新SessionのHeartbeatだけを維持すること、Task receiptと`AVAILABLE`遷移を拒否すること、手動再試行で整理を完了できることを確認した。
- Coordinator検証：対象Unit 11件、Reconnect Integration 4件、障害注入Integration 4件、`npm run typecheck:runner`、対象ESLint、`git diff --check`、未追跡成果物のwhitespace checkがすべて成功した。
- Repository全体回帰は、子Ticket受入後のAWOP-05-09 Group統合Snapshotで実行する。

## Coordinator統合変更要求（attempt-04）

AWOP-05-09 Group最終Snapshotの`npm run check`で、C3が変更した`tests/unit/awop-05-09-reconnect-reconcile.test.ts`の型エラーを検出したため、C3を`IN_PROGRESS`へ戻す。Production挙動と既存ACは変更せず、同Test fixtureの型を契約へ合わせる。

- `RunnerReconnectTransportPort`へ渡すfixtureで、`runnerId`、`schemaVersion`、`restoreGeneration`のbranded typeを失わない。
- Worktree fixtureの`discardStatus`を`"NOT_TARGETED" | "DISCARD_PENDING"`として保持する。
- retry delay callbackの`delayMs`に明示型を付け、暗黙の`any`を解消する。
- 対象Unit／Integration Test、`npm run typecheck:spikes`、対象ESLint、`git diff --check`を実行する。Repository全体`npm run check`はCoordinatorが修正後Snapshotで再開する。

## Coordinator Review（attempt-04）

- Unit Test fixtureだけにbranded type、`discardStatus` literal union、`delayMs: number`が適用され、Production挙動と既存C3契約が変わっていないことを確認した。
- Coordinator再検証：`npm run typecheck:spikes`、対象Unit Test 11件、対象ESLint、`git diff --check`が成功した。
- 前回のGroup統合Typecheck失敗は解消した。Repository全体`npm run check`はC3再受入後の同一Group Snapshotで失敗地点から再確認する。
