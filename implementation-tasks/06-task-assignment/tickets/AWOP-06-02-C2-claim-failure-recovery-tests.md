# AWOP-06-02-C2: 受領Transaction失敗回復試験

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) 節9.1
- 対応AC：AC-03、20.1共通安全確認
- 親チケット：AWOP-06-02
- 依存：AWOP-06-02-C0、AWOP-06-02-C1

## 目的

stale Version、deadlock、途中例外、重複RequestでTransactionが部分成功しないことと、最新の受領不可理由を返すことを確認する。

## 対象

- [ ] deadlock retryを試験する
- [ ] stale Assignee／Role／Permission、Queue、Conflict Versionを試験する
- [ ] 途中例外と重複Requestを試験する
- [ ] rollback後の最新拒否理由を検証する

## 受け入れ条件

- [ ] 失敗した受領にLease、Reservation、outboxが残らない
- [ ] Application事前確認だけで排他を済ませない
- [ ] retryで副作用を重複作成しない

## 検証

- [ ] DB障害・競合Integration Test
