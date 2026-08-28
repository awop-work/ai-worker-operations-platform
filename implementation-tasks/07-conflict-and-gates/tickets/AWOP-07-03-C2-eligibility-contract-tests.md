# AWOP-07-03-C2: Eligibility向けConflict契約試験

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.5、10.7
- 対応AC：AC-04、AC-05、AC-15
- 親チケット：AWOP-07-03
- 依存：AWOP-07-03-C0、AWOP-07-03-C1

## 目的

領域06がConflict Engineを再実装せず、保存済みDecisionと適用Predicateを受領判定へ利用できる契約を固定する。

## 対象

- [ ] 受領predicate向け結果Contractを定義する
- [ ] 六種類のDecisionが受領可否・待機理由へ変換できることを試験する
- [ ] 判定直後のMap、Queue、Reservation更新を再現する

## 受け入れ条件

- [ ] 領域06が独自Conflict判定を持たずに利用できる
- [ ] stale Decisionがeligibility trueにならない
- [ ] CONFIRMED_CONFLICTを隠さず理由として返せる

## 検証

- [ ] IP-06契約Test
