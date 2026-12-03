# AWOP-06-03-C0: 同一Task同時受領試験

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) 節9.1
- 対応AC：AC-03、20.1共通安全確認
- 親チケット：AWOP-06-03
- 依存：AWOP-06-02

## 目的

DB Barrierで同一Taskへの同時受領を再現し、有効ClaimとExecutionが最大一件になることを確認する。

## 対象

- [x] 二Userによる同一Task同時受領
- [x] 同じ受領Requestのretryとoperation ID再送
- [x] Transaction開始後のAssigneeまたはRole／Permission変更
- [x] 敗者へ返す最新Assigneeと拒否理由

## Write Scope

- `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts`
- `tests/integration/awop-06-03-same-task-concurrency.test.ts`（新規）
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-03-C0/`（新規Summaryのみ）

上記Claim Transaction以外の本体実装、Prisma schema／migration、共有fixture、package設定、Ticket状態は変更しない。

## 受け入れ条件

- [x] 同一Taskの有効ClaimとExecutionは最大一件
- [x] 失敗受領にLease、Reservation、outboxを残さない
- [x] retryで副作用を重複作成しない

## 検証

- [x] DB Barrier Integration Test
- [x] API成功者／敗者応答Test

Worker Hostに安全なTest DB profileが渡っていない場合、Workerは実装、非DB局所Validation、DB Testの静的確認まで行う。DB Integration Testの実行は、既存の専用`awop_test`設定を保持するCoordinatorが受入前に行う。
