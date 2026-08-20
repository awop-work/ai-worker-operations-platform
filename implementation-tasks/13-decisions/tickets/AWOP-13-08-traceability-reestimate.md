# AWOP-13-08: 安定要件ID、追跡表、再見積もり

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements-draft.md` 1、`requirements/01-overview.md` 1、`requirements/11-release-plan.md` 19.5〜19.6、`requirements/12-acceptance-scenarios.md` 20、`requirements/13-decisions.md` 21〜22
- 対応AC：AC-01〜AC-22、20.1
- 依存：AWOP-13-01〜AWOP-13-07

## 目的

要件、決定、実装チケット、Test、Evidenceの変更影響を追跡できる状態にし、決定後の工数を更新する。

## 対象

- [ ] 規範要件へ重複しない安定IDを割り当てる
- [ ] 要件ID、A/B/C、AWOP、AC、Test、Evidenceの追跡表を作る
- [ ] 仕様変更時に同時更新する項目とReview手順を定める
- [ ] 技術スパイクとB項目の決定結果を反映して工数と依存を再確認する

## 対象外

- 要件内容の無断変更
- 工数を合わせるためのScope削減

## 受け入れ条件

- [ ] P0規範要件のすべてに実装先と検証先がある
- [ ] 存在しない、重複した、循環する参照を検出できる
- [ ] 見積もりの前提、差分、残Riskが記録される

## 検証

- [ ] ID一意性と参照先の自動検査
- [ ] AC-01〜AC-22と20.1のCoverage検査
- [ ] 領域別および全体工数の再集計

## 実装メモ

既存Markdownと短い検査Scriptで管理する。要件管理製品や独自DSLは追加しない。
