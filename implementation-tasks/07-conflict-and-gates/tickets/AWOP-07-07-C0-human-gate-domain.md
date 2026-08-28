# AWOP-07-07-C0: Human Gate Domainと状態遷移

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.6、12.4
- 対応AC：AC-04、AC-11、AC-22
- 親チケット：AWOP-07-07
- 依存：AWOP-07-06、IP-02のMembershipとRole

## 目的

Human Gateの判断対象、選択肢、Evidence、状態と承認／却下／差し戻し／再エスカレーション遷移を定義する。

## 対象

- [ ] Gate ID、状態、判断対象、選択肢、Evidenceを保存する
- [ ] 承認、却下、差し戻し、再エスカレーションを実装する
- [ ] 条件付き承認を差し戻しとして扱う
- [ ] Task WAITING Blocker参照を保持する

## 受け入れ条件

- [ ] 条件付き承認を保存できない
- [ ] Gateを自動承認、自動解除、期限切れにしない
- [ ] エスカレーションで新Gateを作らない

## 検証

- [ ] 状態遷移Unit Test
