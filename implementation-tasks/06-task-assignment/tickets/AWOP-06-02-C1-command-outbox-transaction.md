# AWOP-06-02-C1: Runner Command transactional outbox接続

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) 節9.1
- 対応AC：AC-03、20.1共通安全確認
- 親チケット：AWOP-06-02
- 依存：AWOP-06-02-C0、IP-01の耐久Command境界

## Write Scope

- `src/control-server/task-assignment/claim-reservation/`（既存C0受領TransactionへのCommandOutbox接続。Commandの送信・再送処理は追加しない）
- `tests/unit/awop-06-02-C1-command-outbox-transaction.test.ts`
- `tests/integration/awop-06-02-C1-command-outbox-transaction.test.ts`
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-02-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の`prisma/models/operation-events.prisma`、Schema／Migration、Runner Journal、Transport、API、UI、共有設定、`package.json`、既存tsconfig、Ticket状態、`EXECUTION_ORDER.md`、領域README、AWOP-09-02のSource／Testは変更しない。既存CommandOutbox境界へ接続できない追加Schemaが必要になった場合は、実装を広げずCoordinatorへ返す。

## 目的

受領TransactionへRunner Commandのtransactional outbox登録を接続し、占有RecordとCommand送信のIdentityを一致させる。

## 対象

- [x] Runner Commandを同じTransactionでoutbox登録する
- [x] Operation IDとExecutionを占有Recordへ関連付ける
- [x] 送信失敗時に同じOperation IDで再送可能にする

## 受け入れ条件

- [x] Command outboxだけ、または占有Recordだけが残らない
- [x] 送信失敗時も占有の所在が不明にならない
- [x] 同じOperation IDで再送できる

## 検証

- [x] outbox Transaction Integration Test
