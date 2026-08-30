# AWOP-05-09-C1: Lease watchdogとprocess停止

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6、[13 Decisions](../../../requirements/13-decisions.md) B-03
- 対応AC：AC-07、AC-08、AC-18
- 親チケット：AWOP-05-09
- 依存：AWOP-05-09-C0、AWOP-05-08、B-03

## 目的

Lease更新不能をLocal Runnerで検出し、Checkpoint保存後にTask process groupを期限付きで停止する。

## 対象

- [ ] 60秒のLease更新失敗を検出するlocal watchdogを実装する
- [ ] 新規Command受付を停止してCheckpoint保存を開始する
- [ ] SIGTERM送信と30秒後のSIGKILLを実装する
- [ ] process消滅確認前に重い実行枠を再利用しない
- [ ] Cancel済みTaskの旧Executionに属するAI CLI、Test、Build、Repository由来Commandのprocess groupを終了し、消滅を確認する

## 対象外

- Server側WAITING状態機械
- 再接続時の新Execution作成

## 受け入れ条件

- [ ] Leaseを60秒更新できない場合に新規Commandを開始しない
- [ ] 正常停止しないprocess groupを30秒後に強制終了する
- [ ] process消滅前に実行枠を再利用しない
- [ ] Cancel済みTaskのstale Resultと再開を拒否する前提となる旧processの消滅を確認し、Worktree自動削除やRemote操作を行わない

## 検証

- [ ] watchdogのUnit Test
- [ ] TERM無視processのIntegration Test
