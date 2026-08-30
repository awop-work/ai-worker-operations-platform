# AWOP-06-03-C0: 同一Task同時受領試験

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) 節9.1
- 対応AC：AC-03、20.1共通安全確認
- 親チケット：AWOP-06-03
- 依存：AWOP-06-02

## 目的

DB Barrierで同一Taskへの同時受領を再現し、有効ClaimとExecutionが最大一件になることを確認する。

## 対象

- [ ] 二Userによる同一Task同時受領
- [ ] 同じ受領Requestのretryとoperation ID再送
- [ ] Transaction開始後のAssigneeまたはRole／Permission変更
- [ ] 敗者へ返す最新Assigneeと拒否理由

## 受け入れ条件

- [ ] 同一Taskの有効ClaimとExecutionは最大一件
- [ ] 失敗受領にLease、Reservation、outboxを残さない
- [ ] retryで副作用を重複作成しない

## 検証

- [ ] DB Barrier Integration Test
- [ ] API成功者／敗者応答Test
