# AWOP-04-07-D1: 不合格分類と再計画Proposal

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.1、7.6
- 対応AC：AC-02、AC-16
- 親チケット：AWOP-04-07
- 依存：AWOP-04-07-D0

## 目的

不合格理由を追加調査、実装修正、方針変更、判断要求へ分類し、Supervisorが次処理を選べる再計画Proposalへ変換する。

## 対象

- [ ] 不合格理由を4分類する
- [ ] Supervisor向け再計画Proposalを型定義する
- [ ] stale Execution／Contract Resultを拒否する
- [ ] 重複Resultを重複再計画へ変換しない

## 受け入れ条件

- [ ] 不合格時に構造化された次処理材料を返す
- [ ] stale評価結果を現在Executionへ適用しない
- [ ] 汎用Scoring Frameworkを追加しない

## 検証

- [ ] Contract不一致、判断不能、重複Result否定Test
