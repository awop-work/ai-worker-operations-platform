# AWOP-12-01: 要件、AC、Test、Evidence対応表

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：[12](../../../requirements/12-acceptance-scenarios.md) 20
- 対応AC：AC-01〜AC-22、20.1
- 依存：AWOP-13-08

## 目的

規範要件からTest結果とEvidenceまでを一方向に追跡できるようにする。

## 対象

- [ ] 要件ID、A決定、AC、Test Case、Evidence欄を作る
- [ ] 一つの要件に複数Testを対応付けられるようにする
- [ ] 対象Release Candidateと実行日時を記録する

## 対象外

- 新しい要件の追加
- Test管理製品の導入

## 受け入れ条件

- [ ] AC-01〜22と20.1に少なくとも一つのTest Caseがある
- [ ] Test未実行とEvidence欠落を判別できる
- [ ] 要件変更時に影響Testを抽出できる

## 検証

- [ ] ID重複と参照切れの機械確認
- [ ] AC全件のCoverage確認

## 実装メモ

領域13の追跡表を拡張する。別のTest管理製品や独自DSLは導入しない。
