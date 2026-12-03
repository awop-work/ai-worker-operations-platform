# port-cp-observability-conflict 実行Summary

- Task: port-cp-observability-conflict
- Worker: slot-2
- Attempt: 8a46560c-9ee9-40af-943b-33da44da5d0b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T14:02:56.639Z

## 実行結果

指定の2コミットを確認し、旧版の対象API、直接参照、運用メトリクスの12試験、およびRust側の関連実装を照合した。対象名・主要シンボルでの検索ではRustに同等APIを確認できなかった。ただし、異なる名称や構造による代替と全検査項目の網羅的照合は完了していないため、移植漏れの全数確定には至っていない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455^{commit}; git rev-parse --verify 81a55d6^{commit}: 両コミットを確認。読み取り時に一時キャッシュ作成の権限警告が出たが、Gitの参照と検索は成功した。
- git grep および git show による指定スコープの読み取り: 旧APIの直接参照、対象試験名、Rustの関連シンボルを検索した。テストは実行していない。

## Findings

- 報告（未検証）: 観測事実: 26d9455の指定されたsrc/tests内では、運用メトリクス3モジュールの製品コードからの直接呼び出しは検索で見つからなかった。モジュール間参照は operational-alerts.ts:8-11 → operational-counter-aggregation.ts、operational-counter-aggregation.ts:1-10 → operational-metrics.ts。単体APIの直接利用は tests/unit/awop-10-07-c0-safe-metrics-labels.test.ts:9、awop-10-07-c1-alert-runbook-thresholds.test.ts:5-10、awop-10-07-r1-retry-stale-counter-aggregation.test.ts:5-12 にある。これは指定範囲での静的検索の結果であり、外部利用者が存在しないことの証明ではない。
- 報告（未検証）: 観測事実: operational-metrics.ts:52-57,93 はQueue age、Heartbeat age、Retry、Stale rejection、Storage usageをsinkに記録する。既存試験は tests/unit/awop-10-07-c0-safe-metrics-labels.test.ts:11,35,50 の3件で、5種類の出力、安全なラベル、無効値のsink到達前拒否を確認する。
- 報告（未検証）: 観測事実: operational-alerts.ts:14-20,28-33,135-184,224-257 は5分類とRunbook参照、完全かつ明示承認済みの閾値、閾値評価を扱う。tests/unit/awop-10-07-c1-alert-runbook-thresholds.test.ts:43,61,109,139 の4件は承認済み設定、分類とRunbook、Retry/Staleの累積評価、閾値未満と無効サンプルを確認する。
- 報告（未検証）: 観測事実: operational-counter-aggregation.ts:62,113,144,171 は系列と増分を検証し累積する。tests/unit/awop-10-07-r1-retry-stale-counter-aggregation.test.ts:64,98,121,144,182 の5件はRetryとStaleの累積閾値、系列分離と空入力、不正な増分・ラベル、エラー正規化と検証順序を確認する。
- 報告（未検証）: 観測事実: 26d9455の指定src/tests内で conflict-review-trigger.ts、conflict-review-runner-recovery.ts の直接importや、それぞれの主要公開関数の外部呼び出し・直接試験は検索で見つからなかった。uncertainty-routing.ts:80 の routeUncertainty は uncertainty-routing-contract.ts:264,332 に利用され、同contractの parseConflictUncertaintyRouting は conflict-review-trigger.ts:108 から利用される。独立APIの公開自体は存在するため、製品接続の未確認とAPI動作の欠落候補は分けて扱う必要がある。
- 報告（未検証）: 観測事実: uncertainty-routing.ts:39-65,80-86 は6種類の不確実性をClarifying、Explore、Conflict Review、Human Gate、未登録Repositoryのblocker、または何もしない経路へ分類し、COVERAGE_ONLYだけ実装を許す。uncertainty-routing-contract.ts:255-275,284-345 はreason・missing evidence・サーバー所有ID・実装許可を検証し、同ファイル:350-420 は残余Task relationとproposalの一致を検証する。
- 報告（未検証）: 観測事実: conflict-review-trigger.ts:74-93,100-152 は機械判定済みならReviewを抑止し、先行するClarification／Explore／Human decisionと残余Task relationを判定する。conflict-review-runner-recovery.ts:315-335,345-380,445-471,479-496,514-568 は固定Runner選択、offline時のWAITINGとArtifactからの再開、再接続Sessionへのbinding、古いExecution／Session／Contract／Mapと重複Resultの拒否を提供する。
- 報告（未検証）: Rust側の関連箇所: 81a55d6の crates/awop-control-plane/src/conflict_physical.rs:288-292 と conflict_semantic.rs:273-279 は NEEDS_REVIEW を含む機械判定を返す。browser_dashboard_conflict.rs:88-110 は既存Conflict decisionの表示を扱い、request_specification_conflict_gate.rs:68-93 は仕様競合Gateを扱う。これらの箇所だけでは旧trigger、uncertainty routing、Runner recoveryの代替とは確認できない。
- 報告（未検証）: 未確定: 81a55d6のRustクレートに対する対象名・主要概念・メトリクス名での検索では、運用メトリクスのsink／累積／承認閾値評価や、上記Conflict Reviewのrouting／recoveryに対応する実装を見つけられなかった。一方、配布コミットには対象TypeScriptファイル自体が残っている。したがって現時点では『Rust代替を確認できない』までが証拠に基づく結論であり、配布物全体から動作が失われたとは断定できない。

## Follow-up

- Rustのproduction compositionと各関連経路を名前に依存せず追跡し、旧APIの各分岐・検証項目に対応する実装と試験を行単位で照合する。
- 旧Conflict対象について、間接参照や別名による利用と既存検査を追加調査し、直接参照検索の結果を全利用者・全試験の結論に拡張できるか確認する。
