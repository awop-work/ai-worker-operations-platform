# review-g2-rust-request-db-test-equivalence 実行Summary

- Task: review-g2-rust-request-db-test-equivalence
- Worker: slot-1
- Attempt: 37b34a07-a1ca-475f-86dd-8f26bd46e53a
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-07T04:44:46.666Z

## 実行結果

指定範囲で旧試験とRustのHTTP・実DB試験を照合した。既存のRust試験を再利用できる条件はあるが、3系統全体の同等性は確認できない。特に初期Planの競合・ID互換、会話配送の失敗復旧、Plan reviewの認可と冪等性に追加の証拠が必要。旧DBゲート撤去はG1受入後とする。

## 変更Path

- なし

## 検証

- 指定されたソース、CI設定、互換性行列の読み取り: 静的照合を実施。指示に従い、試験実行、DB操作、外部接続、ファイル変更は行っていない。CI設定は実行対象の証拠であり、今回の実行成功の証拠ではない。

## Findings

- 報告（未検証）: 観察・CI: Rust CIは隔離PostgreSQLを作成し、既存migrationを適用した後、ignored指定のbrowser_auth_httpとdatabase_contractを直列実行する（.github/workflows/ci.yml:89、:104、:180）。database_contractはスキーマ・migration・旧セッション契約の試験であり、依頼処理の同等性をそれだけで示さない（crates/awop-control-plane/tests/database_contract.rs:6、:92、:180）。旧C14はcritical database gateに明示され、resetとskipを許さないTAP検証を伴う（.github/workflows/ci.yml:255、:271、.github/actions/run-database-gate/action.yml:31、:64、:89）。C2とC16はci.ymlに直接列挙されていない。matrix先のactionは指定読取範囲外のため、その経路での実行有無は断定できない。
- 報告（未検証）: 観察・C2初期Plan: 旧試験は会話と承認後、Plan・Group・Task・依存関係を保存し、同一／異なる提案の並行実行、ID省略・重複・旧形式ID、再送時のグラフ一致と衝突をDB行数まで確認する（tests/integration/awop-09-21-c2/request-plan-control.test.ts:294、:485、:500、:529、:548、:582、:602、:651）。Rustの認証済みHTTP実DB試験には初期Plan受領時の容量競合と相手transactionのcommit／rollbackがある（crates/awop-control-plane/tests/browser_auth_http.rs:8097、:8124）。CIはstores_initial_graph_queue_and_conflict_in_one_transactionも指定する（.github/workflows/ci.yml:190）。ただし、その試験本体は読取範囲外で、旧試験の並行同一／異なる提案や各ID・依存グラフの再送条件を満たすか確認できない。
- 報告（未検証）: 観察・C14会話: 旧試験はWeb／CLIの送信、claim、結果保存、再送、所有者・session・復元世代の境界、承認後の初期Task作成を確認する（tests/integration/awop-09-21-c14/conversation-delivery.test.ts:532、:570、:620、:720、:747、:833、:889、:932）。またhandler rollback後の再試行、停止応答の再起動後の一度だけの履歴表示を確認する（同:999、:1301）。RustではDBに投入した会話状態からHTTP履歴・pending・結果・不正digestを確認し、current draft付きPOSTとRunner結果受領も確認する（crates/awop-control-plane/tests/browser_auth_http.rs:2887、:3024）。Plan revision配送では成功とsafe-stop、結果の重複・変更拒否を確認する（同:2776）。これらは対応する状態表示と配送条件に再利用できるが、旧C14のCLI所有者境界、会話結果handler rollback後の再試行、停止応答の再起動後の一意表示まで同等とは確認できない。
- 報告（未検証）: 観察・C16 Plan閲覧／修正相談: 旧試験は承認済みPlanの読取、同一依頼の冪等な相談送信と保存、古いversionの拒否を確認し、Viewer、他参加者、部外者、他Projectについて読取・送信の応答とDB件数不変を確認する（tests/integration/awop-09-21-c16/plan-route.test.ts:454、:550、:567、:601、:615、:619、:799）。RustはPlan表示、依頼者か否かによるcanReviewPlan、割当済みTaskや古い契約による制限、相談command保存とRunner結果の重複・変更拒否を確認する（crates/awop-control-plane/tests/browser_auth_http.rs:2680、:2739、:2776）。一方、旧試験のViewer・他Project等それぞれのreview POST拒否と無変更、同一ブラウザ相談POSTの再送、古いPlan versionのPOST拒否は、この範囲の対応試験では確認できない。結果配送の重複検証は相談POST自体の冪等性の証拠にはならない。
- 報告（未検証）: 観察・移行条件: 中央の互換性行列は実HTTP・認可と実PostgreSQLの競合・永続化を維持し、旧リセット撤去前に対応試験の準備条件と結果を引き継ぐとしている（spec/docs/migrations/rust/compatibility-matrix.md:19、:20、:181）。同:141はStagingと署名済み配布物の受入後にG2で旧実装等を撤去し、同:159はG1を保留としている。会話のStaging往復は一般Task受入の代替ではない（同:157）。
- 報告（未検証）: 提案・最小範囲: まず指定範囲外の既存Rust DB試験のassertionとCI実行結果を照合し、既に保証された条件は再利用する。その後、証拠が残らない条件だけを補う。候補はC2の同一／異なる提案の並行保存と旧ID・依存グラフ再送、C14の認可・世代失効、rollback再試行と停止応答の再起動後一意性、C16の主体／Project別review拒否とDB不変、同一POST再送とstale version拒否。専用DBの準備条件は維持する。
- 報告（未検証）: 未解決: 読取範囲外のRust lib試験本体、matrix先action、正式Ticket本文・要件本文、実際のCI結果は確認していない。したがって不足と記した項目は『指定範囲の証拠では未確認』であり、既存検証が存在しないことや実装不具合を断定するものではない。

## Follow-up

- 同等性を確定するには、CIが指定する初期Plan関連のRust lib試験本体とmatrix先database-gate action、および対象snapshotのCI結果を読取範囲に追加する。
