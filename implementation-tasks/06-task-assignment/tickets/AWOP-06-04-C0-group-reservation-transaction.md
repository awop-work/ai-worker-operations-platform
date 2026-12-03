# AWOP-06-04-C0: 子Task担当と受領Transaction

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) 節9.2、9.3
- 対応AC：AC-06
- 親チケット：AWOP-06-04
- 依存：AWOP-06-02

## 目的

Task Groupを単一担当としてClaimせず、各子Taskの明示Assignee、Eligibility、Bindingを受領Transactionで確認する。

## 対象

- [x] Groupは単一Assigneeを持たない境界を確認する
- [x] 各子Taskの明示Assignee、Membership、Role／Permission、依存、競合を再判定する
- [x] 各子TaskのRepository／Runner Bindingを確認する
- [x] 子TaskごとにClaim、Lease、Reservation、Executionを作成する
- [x] 一子Taskの失敗時にその子Taskの副作用をRollbackする

## Write Scope

- `src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts`（新規）
- `tests/unit/awop-06-04-child-task-receipt-transaction.test.ts`（新規）
- `tests/integration/awop-06-04-child-task-receipt-transaction.test.ts`（新規）
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-04-C0/`（新規Summaryのみ）

既存のClaim Transaction、Prisma schema／migration、共有fixture、package設定、Ticket状態は変更しない。既存実装またはDB schemaの修正が必要と判明した場合は、Write Scopeを拡張せずCoordinatorへ返す。

## 受け入れ条件

- [x] 各子Taskに別のAssigneeを設定でき、同じAssigneeも設定できる
- [x] 明示Assignee未設定、Viewer、または条件不成立の子Taskは受領できない
- [x] Groupの単一Assigneeや暗黙の一括割当を作成しない
- [x] 子Taskごとの受領結果と理由を独立して記録する

## 検証

- [x] 全件予約とrollback DB Integration Test

Worker Hostに安全なTest DB profileが渡っていない場合、Workerは実装、Unit Test、非DB局所Validation、DB Testの静的確認まで行う。DB Integration Testの実行は、既存の専用`awop_test`設定を保持するCoordinatorが受入前に行う。
