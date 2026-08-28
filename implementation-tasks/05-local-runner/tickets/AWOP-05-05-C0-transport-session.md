# AWOP-05-05-C0: Runner Transport・Session契約

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.3、8.4、8.6
- 対応AC：AC-08、AC-21
- 親チケット：AWOP-05-05
- 依存：AWOP-05-03、AWOP-05-04、IP-01のRunner通信契約

## 目的

Runnerを認証済みのVersion付きTransportへ接続し、再接続ごとに新しいRunner Session IDを払い出して旧Sessionを無効化する。

## 対象

- [ ] HTTPSまたはWSSのRunner接続を実装する
- [ ] Schema Version交渉を実装する
- [ ] 再接続ごとに新しいRunner Session IDを発行する
- [ ] 旧SessionのCommandとResultを拒否する
- [ ] Credential失効とProject権限喪失をSession境界へ反映する
- [ ] 重複接続とstale Sessionを安全に処理する

## 対象外

- Heartbeat／Lease interval制御
- 重いExecution枠、Secret Scanner Queue
- Secret検査、Artifact送信、Server側OFFLINE判定

## 受け入れ条件

- [ ] Version付き認証済みSessionでRunnerが接続する
- [ ] 再接続後のSession IDが変わる
- [ ] 旧SessionのCommandとResultを受け付けない
- [ ] Credential失効またはProject権限喪失後に処理を継続しない

## 検証

- [ ] Unit Test：Session ID、Version交渉
- [ ] Integration Test：接続、再接続、失効
- [ ] 旧Session、重複接続、不正Versionの否定Test

## 実装メモ

IP-01のRunner通信契約を再利用し、独自Envelopeを追加しない。C1がHeartbeatとLeaseをこのSessionへ接続する。
