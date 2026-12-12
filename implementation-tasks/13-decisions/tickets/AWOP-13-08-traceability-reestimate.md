# AWOP-13-08: 安定要件ID、追跡表、再見積もり

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/README.md` 1、`requirements/01-overview.md` 1、`requirements/11-release-plan.md` 19.5〜19.6、`requirements/12-acceptance-scenarios.md` 20、`requirements/13-decisions.md` 21〜22
- 対応AC：AC-01〜AC-22、20.1
- 依存：AWOP-13-01〜AWOP-13-07

## 目的

要件、決定、実装チケット、Test、Evidenceの変更影響を追跡できる状態にし、決定後の工数を更新する。

## 対象

- [x] 規範要件へ重複しない安定IDを割り当てる
- [x] 要件ID、A/B/C、AWOP、AC、Test、Evidenceの追跡表を作る
- [x] 仕様変更時に同時更新する項目とReview手順を定める
- [x] 技術スパイクとB項目の決定結果を反映して工数と依存を再確認する

## 対象外

- 要件内容の無断変更
- 工数を合わせるためのScope削減

## 受け入れ条件

- [x] P0規範要件のすべてに実装先と検証先がある
- [x] 存在しない、重複した、循環する参照を検出できる
- [x] 見積もりの前提、差分、残Riskが記録される

## 検証

- [x] ID一意性と参照先の自動検査
- [x] AC-01〜AC-22と20.1のCoverage検査
- [x] 領域別および全体工数の再集計

## 実装メモ

既存Markdownと短い検査Scriptで管理する。要件管理製品や独自DSLは追加しない。

## Coordinator Review

- 2026-08-23、読み取り専用のReadiness監査を受入済み。対応表、既存Checkerの検査範囲、AC-01〜AC-22／20.1のTest入口、領域12のEvidence Registry、依存参照、P0工数差分を確認した。
- 監査Summary：[AWOP-13-08 Readiness Audit](../../summaries/tickets/13-decisions/AWOP-13-08/20260822T164405Z-worker-2.md)
- 安定要件ID、AC→Test→Evidenceの実行Registry、参照・循環Checker、正規化した再見積もりは未実装であり、受け入れ条件は未達。AWOP-12-01／12-03／12-08を含む領域12の実行Evidenceも未登録である。
- 次の実装は、`requirements-draft.md`と対象要件、`implementation-plan.md`、13領域のTraceability Markdown／Checker／Unit Testを最小Scopeとする。現在はP4が`package.json`と既存13領域文書のWrite Scopeを予約中のため、重複変更を避け、P4受入後に実装TaskをDispatchする。

`w3-awop-13-08-traceability-20260824` attempt 1／2のReport、実差分、訂正Summaryを確認して受け入れた。P0章とAC-01〜AC-22／20.1の安定REQ ID、A/B/C・AWOP・Test・Evidenceの対応、未実行を`PLANNED／NOT_ACCEPTED`に保つGate、短縮依存の正規化と循環検査、親子重複を除く983人日の監査値が揃っている。

attempt 2では重複依存、不存在／絶対PathのExecuted Evidence、不正なEvidence State／Decision、誤ったRequirement Sourceを拒否するNegative Gateを確認した。Coordinator側でも`npm run check:decisions`、Decision Checker Unit Test 23件、全体typecheck、対象Lint、`git diff --check`の成功を再確認した。B-01〜B-08とAC実行Evidenceは未確定のままであり、成功扱いにはしていない。
