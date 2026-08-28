# AWOP-04-07-D0: Evaluator入力と評価結果Contract

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.1、7.6
- 対応AC：AC-02、AC-16
- 親チケット：AWOP-04-07
- 依存：AWOP-04-05、AWOP-04-06、AWOP-03-04

## 目的

Contract Version、受け入れ条件、実装Result、ValidationをEvaluator入力へ固定し、評価項目とEvidence付き結果を型定義する。

## 対象

- [ ] Evaluator入力をVersion固定する
- [ ] 要求適合、範囲内、不要変更なし、品質妥当性を評価項目にする
- [ ] 合格、不合格、判断不能を理由・Evidence付きで保存する
- [ ] 対象Execution／Contract Version不一致を拒否する

## 受け入れ条件

- [ ] ACごとの評価結果を追跡できる
- [ ] 判断不能を合格へ変換しない
- [ ] 対象外／不要変更を合格にしない

## 検証

- [ ] Evaluator契約Unit Test
- [ ] Mock Evaluator契約Test
