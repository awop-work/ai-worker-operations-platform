# AWOP-05-09-C2: 再接続照合と新Execution再開

- 状態：CANCELED
- 優先度：P0
- 見積もり：5人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6、[13 Decisions](../../../requirements/13-decisions.md) B-03
- 対応AC：AC-07、AC-08、AC-17、AC-18
- 親チケット：AWOP-05-09
- 依存：AWOP-05-09-C0、AWOP-05-09-C1、AWOP-05-06、B-03

## 目的

再接続時にCheckpoint、Worktree、Local Git、Journal、Remote操作を照合し、安全な場合だけ同じRunner上の新Executionとして再開する。

## 対象

- [ ] 同じRunner IDと新しいSession IDを使う
- [ ] Checkpoint、Worktree、Local Git、Journal、Remote操作を照合する
- [ ] 旧Executionの停止を確認する
- [ ] Command／Testの未完了を再実行候補にし、Git外部操作は観測結果へ分ける
- [ ] 安全な場合だけ新Executionを作成して再開する
- [ ] Cancel済みTaskは再開せず、旧Executionのstale Resultを拒否し、Worktreeを破棄対象として記録する
- [ ] Cancel後整理を再接続直後1回、失敗時5秒固定間隔で3回の合計4 attempt実行し、整理中と上限後を`PAUSED`にする

## 対象外

- AI CLI Session内部状態の復元
- Integration EvidenceとDONE判定

## 受け入れ条件

- [ ] 再接続後は同じRunner ID、新しいSession IDとExecution IDを使う
- [ ] Cancel済み、旧復元世代、照合不一致Taskを再開しない
- [ ] Git外部操作を未確認のまま再実行しない
- [ ] 上限到達後は`CANCEL_CLEANUP_FAILED`を記録し、新しいTask受領と`AVAILABLE`遷移を拒否する。手動再試行と全段階完了後の`AVAILABLE`だけを許可する

## 検証

- [ ] Network切断から新Execution再開までのIntegration Test
- [ ] stale Session／Executionの否定Test
