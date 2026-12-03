# AWOP-06-03-C1: 重複範囲と受領障害試験

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) 節9.1
- 対応AC：AC-03、20.1共通安全確認
- 親チケット：AWOP-06-03
- 依存：AWOP-06-03-C0

## 目的

異なるTaskの同一WRITE範囲、Version更新、deadlock、応答喪失をBarrierで再現しReservationが一件だけ成功することを確認する。

## 対象

- [x] 異なるTaskによる同一WRITE範囲同時受領
- [x] Transaction開始後のConflict／Map Version更新
- [x] deadlock、connection切断、commit直後の応答喪失

## Write Scope

- `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts`
- `tests/unit/awop-06-03-claim-reservation-faults.test.ts`（新規）
- `tests/integration/awop-06-03-overlap-fault-concurrency.test.ts`（新規）
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-03-C1/`（新規Summaryのみ）

上記以外の本体実装、Prisma schema／migration、共有fixture、package設定、Ticket状態は変更しない。既存DB境界で要件を満たせない場合はWrite Scopeを拡張せずCoordinatorへ返す。

## 受け入れ条件

- [x] 重なるReservation成功は最大一件
- [x] Version変更後のstale受領を成功させない
- [x] sleepだけに依存せずBarrierで競争点を固定する

## 検証

- [x] Reservation競争Integration Test
- [x] 障害注入Test

Worker Hostに安全なTest DB profileが渡っていない場合、Workerは実装、Unit Test、非DB局所Validation、DB Testの静的確認まで行う。DB Integration Testの実行は、専用`awop_test`を保持するCoordinatorが受入前に行う。
