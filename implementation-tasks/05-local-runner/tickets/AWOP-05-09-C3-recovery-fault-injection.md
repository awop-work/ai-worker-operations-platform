# AWOP-05-09-C3: Checkpoint・停止・再開障害試験

- 状態：CANCELED
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6、[13 Decisions](../../../requirements/13-decisions.md) B-03
- 対応AC：AC-07、AC-08、AC-17、AC-18
- 親チケット：AWOP-05-09
- 依存：AWOP-05-09-C0、AWOP-05-09-C1、AWOP-05-09-C2、B-03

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
