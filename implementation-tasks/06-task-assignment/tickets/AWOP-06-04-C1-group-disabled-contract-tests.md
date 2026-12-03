# AWOP-06-04-C1: Task Group受領理由と失敗試験

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) 節9.2、9.3
- 対応AC：AC-06
- 親チケット：AWOP-06-04
- 依存：AWOP-06-04-C0

## 目的

予約済みGroupのdisabled理由と、競合・途中制約違反・同時Group受領時の全件失敗契約を固定する。

## 対象

- [x] 別UserへGroupとAssigneeを含むdisabled理由を返す
- [x] 子Task競合、途中制約違反、同時Group受領を試験する
- [x] 同一Repositoryで一Taskにまとめられる場合を自動分割しないことを確認する

## Write Scope

- `src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts`
- `tests/unit/awop-06-04-child-task-receipt-transaction.test.ts`
- `tests/integration/awop-06-04-child-task-receipt-transaction.test.ts`
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-04-C1/`（新規Summaryのみ）

要件9.2–9.3とC0の確定契約に従い、各子Taskの受領結果は独立させる。「途中失敗で部分予約を残さない」は失敗した子Task自身の副作用を全てRollbackする意味とし、成功済み兄弟TaskをGroup単位でRollbackする契約へ変更しない。上記以外の本体実装、Prisma schema／migration、既存Claim Transaction、共有fixture、package設定、Ticket状態は変更しない。

## 受け入れ条件

- [x] 別Userが予約済み子Taskを受領できない
- [x] 途中失敗で部分予約を残さない
- [x] 不要なTask分割を自動生成しない

## 検証

- [x] Group Eligibility Unit Test
- [x] 否定系Integration Test

Worker Hostに安全なTest DB profileが渡っていない場合、Workerは実装、Unit Test、非DB局所Validation、DB Testの静的確認まで行う。DB Integration Testの実行は、専用`awop_test`を保持するCoordinatorが受入前に行う。
