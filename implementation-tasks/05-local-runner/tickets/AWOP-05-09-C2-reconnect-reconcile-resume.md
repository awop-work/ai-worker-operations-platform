# AWOP-05-09-C2: 再接続照合と新Execution再開

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：5人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6、[13 Decisions](../../../requirements/13-decisions.md) B-03
- 対応AC：AC-07、AC-08、AC-17、AC-18
- 親チケット：AWOP-05-09
- 依存：AWOP-05-09-C0、AWOP-05-09-C1、AWOP-05-06、B-03

## Write Scope

- `src/local-runner/reconnect-reconcile.ts`
- `tests/unit/awop-05-09-reconnect-reconcile.test.ts`
- `tests/integration/awop-05-09-reconnect-reconcile.test.ts`
- `implementation-tasks/summaries/AWOP-05-09-C2/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存のCheckpoint、Operation Journal、Transport／Session、Task Worktree、Runner Queueの契約を利用する。必要な依存は注入Portで表現し、未提供のHost bootstrap、Production起動入口、Server API／Schema／Migration、UI、Package、既存C0／C1の形式変更は行わない。Ticket status、`implementation-tasks/README.md`、`implementation-tasks/EXECUTION_ORDER.md`、親TicketはCoordinatorが管理する。

## Start Gate（2026-09-06）

- Group：AWOP-05-09
- Integration target：`main`
- Group Branch：`awop-05-09-recovery`
- Base Snapshot：C0／C1受入済みの専用Branch HEAD（`271feea`）
- 依存確認：AWOP-05-09-C0、AWOP-05-09-C1、AWOP-05-06、AWOP-05-08-I1-R5は`DONE`。B-03 Revision 1は`requirements/13-decisions.md`で確定済み。
- 競合確認：同時進行Ticketはなく、上記Write Scopeと重複する`IN_PROGRESS`／`BLOCKED` Ticketはない。

## 目的

再接続時にCheckpoint、Worktree、Local Git、Journal、Remote操作を照合し、安全な場合だけ同じRunner上の新Executionとして再開する。

## 対象

- [ ] 同じRunner IDと新しいSession ID／Execution IDを発行する
- [ ] Checkpoint、Worktree、Local Git、Journal、Remote操作の観測結果を照合する
- [ ] 旧Executionの停止確認を注入Port経由で行う
- [ ] Command／Testの未完了を再実行候補にし、Git外部操作は未確認の観測結果へ分ける
- [ ] 不一致・破損・旧世代を安全側へ分類し、安全な場合だけ新Executionを作成して再開する
- [ ] Cancel済みTaskは再開せず、旧Executionのstale Resultを拒否し、Worktreeを破棄対象として記録する
- [ ] Cancel後整理の状態を既存B-03契約へ委譲し、整理中と上限後を`PAUSED`にする

## 対象外

- AI CLI Session内部状態の復元
- Integration EvidenceとDONE判定

## 受け入れ条件

- [ ] 再接続後は同じRunner ID、新しいSession IDとExecution IDを使う
- [ ] Cancel済み、旧復元世代、照合不一致Taskを再開しない
- [ ] Git外部操作を未確認のまま再実行しない
- [ ] 上限到達後は`CANCEL_CLEANUP_FAILED`を記録し、新しいTask受領と`AVAILABLE`遷移を拒否する。手動再試行と全段階完了後の`AVAILABLE`だけを許可する

## 検証

- [ ] Network切断から同じRunner／新Session／新Executionの再開までのIntegration Test
- [ ] Checkpoint／Worktree／Git／Journal／Remote観測の不一致と、stale Session／Execution／restore generationの否定Test
- [ ] Cancel済みTaskの再開・stale Result拒否とB-03委譲結果のUnit／Integration Test
