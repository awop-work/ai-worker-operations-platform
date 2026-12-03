# review-map-projections-dec03l 実行Summary

- Task: review-map-projections-dec03l
- Worker: slot-1
- Attempt: 8c414f31-44ef-45a5-995d-993642b584bc
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T01:38:47.393Z

## 実行結果

固定版 26d9455 と 81a55d6、および既存の保存行照合を調査した。ダッシュボードとRepository別Mapで、復元世代の異なる進捗に結び付いた保存済み草案の表示差を確認した。グラフの代表的な保存行と公開値の対応も確認したが、9+2公開宣言の全分岐について同一性または差を確定するには証拠が不足する。

## 変更Path

- なし

## 検証

- git show / git grep（固定コミットの対象ソースと試験を読み取り）: 26d9455 と 81a55d6 を確認。実装や試験の実行は行っていない。
- docs/migrations/rust/2026-11-30-parity/map-analysis-reads.md と関連台帳の確認: 既存の同一PostgreSQL保存行を使った654条件の比較結果を確認。グラフの全分岐を網羅した比較とは扱えない。

## Findings

- 報告（未検証）: ダッシュボード側2公開関数: 旧 initialAnalysisProgressProjection は project-map-read-model-repository.ts:105 と同ファイル内 projectMapProjection から呼ばれ、復元世代が異なる進捗を null にする（project-dashboard-read-model-map-mapping.ts:277-290）。旧 projectMapProjection は project-dashboard-read-model-reader.ts:540,994 から呼ばれ、草案候補を進捗の世代判定より先に選ぶ（同 mapping.ts:467-495,540-560）。Rust の browser_dashboard_maps.rs:81-93 は map_repository_view.rs:147-174 を呼び、異なる世代の進捗を持つ binding を草案検索前に除外する。既存の map-analysis-reads.md と map-analysis-read-cases.tsv は、CLAIMED binding、旧世代の進捗、DRAFT または SUBMITTED 草案の保存行で、旧ダッシュボードは草案を返し Rust は返さず UNINITIALIZED となる4条件を記録する。同じ4条件で進捗を現世代にすると応答は一致する。旧の単体ケースは tests/unit/initial-analysis-progress.test.ts:55,115、Rustの保存行試験は browser_dashboard_maps.rs:183-185,270-320。残り: 各 disabledReason、Runner選択、失効・失敗・時刻同値の全組合せについて一覧・詳細の両入口を通した同一保存行の結果は未確定。
- 報告（未検証）: Map側9公開宣言: PROJECT_MAP_READ_MODEL_INVARIANT_MESSAGE、7個の ROOT／VERSION／REPOSITORY／NODE／VERSION_NODE／EDGE／EVIDENCE SELECT、mapProjectMapRows は旧 project-map-read-model-reader.ts:75-217 の失敗処理、各行取得、投影に使われる。旧 mapping.ts:628-675,781-910 は root・世代・Versionを検証し、node・relation・証拠と未確認項目を codeGraph／impactMap に組み立てる。Rust の browser_maps.rs:91 → map_read.rs:78-186,226-280,477-565 が対応する。旧 tests/project-maps/map-read-api.test.ts:281-289,449-475 は現在のMapと保存済み証拠コピーの正規化を検査し、Rust tests/browser_auth_http.rs:1141-1176 はコピーを参照する relation が元の evidence ID を返し、証拠1件と未確認項目2件を返す保存行を検査する。これは代表ケースの対応であり全分岐の同一性の証明ではない。残り: 7 SELECT それぞれの異常・欠落行、複数証拠の summary 選択、ソート、循環・異なるスナップショット・不正な参照について、同一保存行を両版のグラフ入口に通した結果と、対応するHTTP応答が必要。

## Follow-up

- 既存の保存行試験だけでは未確定の入力について、同一DB状態から旧新の一覧・詳細・グラフ応答を比較した観測結果を提供するか、別途その比較実行を依頼してください。
