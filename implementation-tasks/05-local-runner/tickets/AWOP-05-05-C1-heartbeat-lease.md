# AWOP-05-05-C1: Heartbeat・Lease更新

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.3、8.4、8.6
- 対応AC：AC-08、AC-21
- 親チケット：AWOP-05-05
- 依存：AWOP-05-05-C0

## 目的

C0のRunner Session上でHeartbeatと実行中Lease更新を重いExecutionから独立して送信し、Executionがblockしても接続生存情報を維持する。

## 対象

- [ ] 10秒間隔のHeartbeat送信を実装する
- [ ] 実行中ExecutionのLease更新を実装する
- [ ] HeartbeatとLease更新を重いExecution処理から分離する
- [ ] Session更新・再接続時に旧interval処理を停止する
- [ ] clock境界と遅延送信を安全に扱う
- [ ] 接続、再接続、Heartbeat、Lease更新のIntegration Testを追加する

## 対象外

- Server側の30秒OFFLINE判定
- 重いExecution同時実行数、Secret Scanner Queue
- Secret検査、Artifact送信

## 受け入れ条件

- [ ] Heartbeatが重いExecutionのblock中も指定間隔で送信される
- [ ] Lease更新が現在のRunner SessionとExecutionへだけ適用される
- [ ] 再接続後に旧SessionのHeartbeat／Lease更新が残らない
- [ ] Credential失効またはProject権限喪失後に更新を継続しない

## 検証

- [ ] Unit Test：interval、Session切替、clock境界
- [ ] Integration Test：Heartbeat、Lease、再接続
- [ ] stale Session、遅延更新の否定Test

## 実装メモ

HeartbeatとLeaseは軽量経路として扱い、AI CLI等の重いExecution Event Loopへ依存させない。C2がExecution枠とQueueを追加する。
