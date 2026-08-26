# AWOP-12-01: 要件、AC、Test、Evidence対応表

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[12](../../../requirements/12-acceptance-scenarios.md) 20
- 対応AC：AC-01〜AC-22、20.1
- 依存：AWOP-13-08

## 目的

規範要件からTest結果とEvidenceまでを一方向に追跡できるようにする。

## 対象

- [x] 要件ID、A決定、AC、Test Case、Evidence欄を作る
- [x] 一つの要件に複数Testを対応付けられるようにする
- [x] 対象Release Candidateと実行日時を記録する

## 対象外

- 新しい要件の追加
- Test管理製品の導入

## 受け入れ条件

- [x] AC-01〜22と20.1に少なくとも一つのTest Caseがある
- [x] Test未実行とEvidence欠落を判別できる
- [x] 要件変更時に影響Testを抽出できる

## 検証

- [x] ID重複と参照切れの機械確認
- [x] AC全件のCoverage確認

## 実装メモ

領域13の追跡表を拡張する。別のTest管理製品や独自DSLは導入しない。

## Coordinator Review（2026-08-27）

Worker-3の実装Report、Summary、`codex/w4-awop-12-01`の実差分を確認し、AWOP-12-01の実装を受入済みとして正式Ticketを`DONE`へ更新した。Candidateは`db669da`を基点にTraceability Registry、Checker、対象Unit Test、Task Summaryの4 Pathだけを変更している。

AC-01〜AC-22／20.1の24 Test Case ID、複数Test Case対応、Release Candidate／UTC時刻／Evidence欄、未実行・Evidence不足を`PLANNED`／`NOT_ACCEPTED`として保持するfail-closed検査、参照切れ・重複検査を確認した。`npm run check:traceability`、`npm run check:decisions`、`npm run typecheck`、`npm run lint`、`npm test`（146成功、17 Skip）は成功済みである。

実際のRelease CandidateごとのTest実行結果とEvidence登録はAWOP-12-03／AWOP-12-08の後続受入範囲であり、AWOP-12-01のRegistry実装完了を妨げない。PR作成後の外部CI、Merge、後続Evidence登録は別Gateとする。
