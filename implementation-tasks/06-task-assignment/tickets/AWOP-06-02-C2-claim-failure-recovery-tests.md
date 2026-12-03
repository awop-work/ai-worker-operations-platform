# AWOP-06-02-C2: 受領Transaction失敗回復試験

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) 節9.1
- 対応AC：AC-03、20.1共通安全確認
- 親チケット：AWOP-06-02
- 依存：AWOP-06-02-C0、AWOP-06-02-C1

## 目的

stale Version、deadlock、途中例外、重複RequestでTransactionが部分成功しないことと、最新の受領不可理由を返すことを確認する。

## 対象

- [x] deadlock retryを試験する
- [x] stale Assignee／Role／Permission、Queue、Conflict Versionを試験する
- [x] 途中例外と重複Requestを試験する
- [x] rollback後の最新拒否理由を検証する

## Write Scope

- `src/control-server/task-assignment/claim-reservation/`（C2の失敗回復、deadlock retry、拒否理由に必要な最小変更だけ。Outbox送信・再送は含めない）
- `tests/unit/awop-06-02-C2-claim-failure-recovery.test.ts`
- `tests/integration/awop-06-02-C2-claim-failure-recovery.test.ts`
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-02-C2/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

次は変更しない：`prisma/models/`、`prisma/migrations/`、API／UI、shared settings、package／tsconfig、Ticket status、`implementation-tasks/README.md`、`implementation-tasks/EXECUTION_ORDER.md`、AWOP-09-02のsource／test。SchemaまたはMigrationの変更が必要になった場合は、実装せずCoordinatorへ返す。

## 受け入れ条件

- [x] 失敗した受領にLease、Reservation、outboxが残らない
- [x] Application事前確認だけで排他を済ませない
- [x] retryで副作用を重複作成しない

## 検証

- [x] DB障害・競合Integration Test
