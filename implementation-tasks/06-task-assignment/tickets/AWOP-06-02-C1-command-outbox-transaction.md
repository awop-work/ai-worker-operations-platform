# AWOP-06-02-C1: Runner Command transactional outbox接続

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) 節9.1
- 対応AC：AC-03、20.1共通安全確認
- 親チケット：AWOP-06-02
- 依存：AWOP-06-02-C0、IP-01の耐久Command境界

## 目的

受領TransactionへRunner Commandのtransactional outbox登録を接続し、占有RecordとCommand送信のIdentityを一致させる。

## 対象

- [ ] Runner Commandを同じTransactionでoutbox登録する
- [ ] Operation IDとExecutionを占有Recordへ関連付ける
- [ ] 送信失敗時に同じOperation IDで再送可能にする

## 受け入れ条件

- [ ] Command outboxだけ、または占有Recordだけが残らない
- [ ] 送信失敗時も占有の所在が不明にならない
- [ ] 同じOperation IDで再送できる

## 検証

- [ ] outbox Transaction Integration Test
