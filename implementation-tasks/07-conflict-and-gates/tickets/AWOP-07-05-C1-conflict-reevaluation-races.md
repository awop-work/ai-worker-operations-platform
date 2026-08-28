# AWOP-07-05-C1: Conflict再判定と競争試験

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.2、10.4、10.7、12.3
- 対応AC：AC-04、AC-15
- 親チケット：AWOP-07-05
- 依存：AWOP-07-05-C0

## 目的

受領、範囲追加、Map更新、Human Gate解決、WAITING再開時にConflictを最新入力で再判定する。

## 対象

- [ ] 各再判定Triggerを実装する
- [ ] 入力Version変更時に古いDecisionを適用しない
- [ ] 承認直後のReservation取得やMap更新との競争を試験する

## 受け入れ条件

- [ ] Human Gate解決後もReservation、FIFO、依存を再確認する
- [ ] stale Decisionを再開へ適用しない
- [ ] 競争時に同時実行可否を誤って緩和しない

## 検証

- [ ] DB Integration／Race Test
