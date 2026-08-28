# AWOP-07-10-C1: 親Task再計画と依存WAITING

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節11.2
- 対応AC：AC-06、AC-11、AC-22
- 親チケット：AWOP-07-10
- 依存：AWOP-07-10-C0

## 目的

子Task作成後、親Taskが継続可能な範囲を再計画し、子Task依存部分だけをReservation維持のWAITINGへ移す。

## 対象

- [ ] 親Taskが継続できる範囲を再計画する
- [ ] 子Task依存部分をWAITINGへ移す
- [ ] Change Reservationを維持する
- [ ] 循環依存を拒否する

## 受け入れ条件

- [ ] 子Taskなしで進める範囲は継続できる
- [ ] 子Task依存親はReservationを維持してWAITINGになる
- [ ] 循環依存を作成しない

## 検証

- [ ] Proposalから子Task／依存作成Integration Test
- [ ] 循環依存否定Test
