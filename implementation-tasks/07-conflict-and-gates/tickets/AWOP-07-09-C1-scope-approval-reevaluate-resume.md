# AWOP-07-09-C1: 範囲追加承認後の再判定と再開

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節11.1、11.3
- 対応AC：AC-11、AC-22
- 親チケット：AWOP-07-09
- 依存：AWOP-07-09-C0

## 目的

範囲追加承認後にMap、Conflict、Reservationを再確認し、追加Reservation取得後だけ新Executionで停止部分を再開する。

## 対象

- [ ] Project全体影響時のProject Adminエスカレーションを扱う
- [ ] 承認後のMap／Conflict／Reservation再確認を行う
- [ ] 追加Reservation取得後に新Executionを作る
- [ ] 停止中Reservation競争、Contract更新、Runner Offlineを試験する

## 受け入れ条件

- [ ] 追加Reservation取得前に再開しない
- [ ] Contract更新後は古い承認を適用しない
- [ ] Runner Offline時に別Runnerへ自動移行しない

## 検証

- [ ] 停止・Gate・再判定・再開Integration Test
