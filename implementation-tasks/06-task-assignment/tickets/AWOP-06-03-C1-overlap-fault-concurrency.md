# AWOP-06-03-C1: 重複範囲と受領障害試験

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) 節9.1
- 対応AC：AC-03、20.1共通安全確認
- 親チケット：AWOP-06-03
- 依存：AWOP-06-03-C0

## 目的

異なるTaskの同一WRITE範囲、Version更新、deadlock、応答喪失をBarrierで再現しReservationが一件だけ成功することを確認する。

## 対象

- [ ] 異なるTaskによる同一WRITE範囲同時受領
- [ ] Transaction開始後のConflict／Map Version更新
- [ ] deadlock、connection切断、commit直後の応答喪失

## 受け入れ条件

- [ ] 重なるReservation成功は最大一件
- [ ] Version変更後のstale受領を成功させない
- [ ] sleepだけに依存せずBarrierで競争点を固定する

## 検証

- [ ] Reservation競争Integration Test
- [ ] 障害注入Test
