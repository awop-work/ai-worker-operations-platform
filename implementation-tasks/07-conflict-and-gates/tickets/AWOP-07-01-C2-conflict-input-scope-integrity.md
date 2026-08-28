# AWOP-07-01-C2: Conflict入力Project Scope整合

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.2、10.3、10.7
- 対応AC：AC-15
- 親チケット：AWOP-07-01
- 依存：AWOP-07-01-C0、AWOP-07-01-C1

## 目的

Conflict入力内のNode、Task、Evidence、Repositoryが同じProject境界に属することを検査し、不整合入力を判定前に拒否する。

## 対象

- [ ] Project内参照の整合検査を実装する
- [ ] cross-project Node、Task、Evidenceを拒否する
- [ ] 削除済みNodeや存在しない参照を区別して拒否する
- [ ] canonical hashが検証済み入力だけから生成されることを確認する

## 対象外

- 競合の意味判定
- Conflict Decisionの適用

## 受け入れ条件

- [ ] 別Projectの参照を混ぜた入力を作成できない
- [ ] 削除済み／欠損参照を判定開始前に検出する
- [ ] 同一Projectの有効入力だけをDecisionへ渡せる

## 検証

- [ ] Project Scope Integration Test
- [ ] cross-project、削除済みNodeの否定Test
