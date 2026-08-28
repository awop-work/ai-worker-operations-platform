# AWOP-09-02-C0: Runner Command耐久送信記録

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 15.1
- 対応AC：AC-08、AC-13、AC-17、20.1
- 親チケット：AWOP-09-02
- 依存：AWOP-01-04、AWOP-05-06、AWOP-09-01

## 目的

Runnerへ送る論理CommandをOperation ID、Payload Digest、Execution、復元世代と同じTransaction境界で耐久化する。

## 対象

- [ ] Operation ID、Payload Digest、対象Execution、復元世代を送信前に保存する
- [ ] 未通知Commandを識別できる状態を持つ
- [ ] 既存Transaction境界を使い別Queue基盤を追加しない

## 受け入れ条件

- [ ] Server再起動後も未通知Commandを特定できる
- [ ] 同じIDへ異なるPayloadを保存できない
- [ ] Command記録なしに外部送信を開始しない

## 検証

- [ ] Transactionと再起動のIntegration Test
