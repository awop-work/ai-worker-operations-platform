# AWOP-07-03-C1: Conflict Decision条件付き適用

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.5、10.7
- 対応AC：AC-04、AC-05、AC-15
- 親チケット：AWOP-07-03
- 依存：AWOP-07-03-C0

## 目的

Decision適用直前にTask、Map、Queue、Claim、Reservationを再確認し、stale DecisionをQueue・受領・再開へ適用しない。

## 対象

- [ ] 適用直前の各Revisionを再確認する
- [ ] stale Decisionを拒否して再判定要求へ変換する
- [ ] NO_CONFLICTでも有効Reservationを再確認する
- [ ] CONFIRMED_CONFLICTを受領不可理由として返す

## 受け入れ条件

- [ ] 古いDecisionをQueue投入、受領、再開へ適用しない
- [ ] NO_CONFLICTでReservation確認を省略しない
- [ ] 判定後更新を再判定へ戻せる

## 検証

- [ ] stale Decisionと楽観排他のIntegration Test
