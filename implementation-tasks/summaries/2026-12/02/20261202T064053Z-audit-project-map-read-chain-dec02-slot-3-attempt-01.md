# audit-project-map-read-chain-dec02 実行Summary

- Task: audit-project-map-read-chain-dec02
- Worker: slot-3
- Attempt: 660c384f-4c5b-418b-a4a3-cdd978b97f37
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T06:40:53.977Z

## 実行結果

固定コミットの旧公開関数とRustの読取り経路を対応付け、既存の654条件、設定選択273照会、草案の保存形式検証から、比較済みの機能、確認された差、残る具体的な入力を整理した。設定GETの結果は開始POSTの互換性を示さない。

## 変更Path

- なし

## 検証

- 固定コミットのgit show/git grepおよび指定された比較記録の読取り: 実施。試験の再実行、ファイル変更、ネットワーク接続は行っていない。

## Findings

- 報告（未検証）: 【対応・repository-view.ts】旧 src/app/api/projects/[projectId]/maps/repository-view.ts:6 の readRepositoryMapQuery は view と repositoryId の値・重複・未知項目を検査し、:69 の repositoryMapJsonResponse は選択Repository、草案、進捗とMapの整合を検査して応答する。利用者は同じディレクトリの route-implementation.ts:48-57。Rustは crates/awop-control-plane/src/browser_maps.rs:42-55,81-112 と map_repository_view.rs:20,66,124 が担当する。map-analysis-read-cases.tsv:2-5 ではRootなしの全体表示、既定および明示Repositoryの表示が一致する。一方、同:50-52 の異なる復元世代の進捗では旧Mapが INITIAL_ANALYSIS、Rustが UNINITIALIZED、設定GETは旧 QUEUED、Rust DISABLED となる。
- 報告（未検証）: 【対応・route-input.ts】旧 src/app/api/projects/[projectId]/maps/route-input.ts:95,115,130 の isValidProjectMapSession、isValidProjectMapReadRouteDependencies、requireProjectMapReadRouteDependencies はセッションと注入先を検査し、:139,163,230,267 の authenticateProjectMapRequest、authorizeProjectMapViewer、readProjectMapIdParam、readProductionProjectMapReadRouteDependencies は認証、PROJECT_VIEW認可とコンテキスト照合、パラメータ解析、本番依存先の取得を行う。利用者は maps/route-implementation.ts:32-46,63-80。Rustは browser_maps.rs:58-81 の認証・認可とBrowserState構成が対応する。project-read-access.tsv:100-106 はMap GETについて有効な所属者4種の200と残る3種の403が一致。map-read-response-contracts.tsv の invalid-project、no-session、session-lookup-failed も両版一致する。ただし認可先例外・保存先例外は表上、旧版のみの条件付き実行であり、Rustとの同条件比較済みではない。
- 報告（未検証）: 【対応・route-serialization.ts】旧 src/app/api/projects/[projectId]/maps/route-serialization.ts:270 の serializeProjectMap はProject ID、Root、CURRENT/EMPTY/DRAFT_NOT_CREATED、VersionとRootの整合、ノード・関連・証拠等を検査し、:342 の projectMapJsonResponse は不正なら503を返す。両関数は maps/route-implementation.ts:11-13,57 と repository-view.ts:3,69-71 が利用する。Rustは browser_maps.rs:90-112 と map_read.rs の read_versions/project が対応する。654条件中Map GET 178件のうち147件はHTTP・JSON・キャッシュが一致したが、これを全シリアライズ入力の一致とは扱えない。具体的な残入力は、RootとVersionの番号不一致、選択RepositoryとVersionの不一致、DRAFT_REVIEWと草案の不整合、進捗の状態とphaseの矛盾、公開テキストに絶対Pathが含まれる保存状態である。これらは旧シリアライザの拒否条件だが、指定比較記録からそれぞれの新旧結果は確認できない。
- 報告（未検証）: 【対応・baseline-analysis/route-implementation.ts】旧 src/app/api/projects/[projectId]/baseline-analysis/route-implementation.ts:180,262,283 の projectIdParam、authenticateRequest、authorizeProjectAdmin はGETとPOSTで共有され、:677 の createBaselineAnalysisRoute と :811,819 の POST/GET が公開入口となる。GETは設定読取りに委譲し、Rust browser_baseline_analysis.rs:136,275,310 がクエリ、選択、設定応答を担う。map-read-response-contracts.tsv はGETの無効Project、セッションなし、認証先失敗を両版で比較し、旧readSetup未接続・例外・nullも個別に記録するが、後者のRust列は未比較。project-read-access.tsv:79-85 は設定GETで管理者200、他6利用者403が一致する。POSTは旧 :538-631 でCSRF、本文、readiness、Runner principal、開始結果を検査し、Rust browser_baseline_analysis.rs:365 と browser_baseline_analysis_start.rs が担当する。654条件と273照会はGETであり、POSTのCSRF拒否、開始不可の409、再開200、新規開始202、同時開始時の永続化はこの証拠では未比較。
- 報告（未検証）: 【対応・project-dashboard-read-model-map-mapping.ts】旧 src/control-server/persistence/project-dashboard-read-model-map-mapping.ts:277 の initialAnalysisProgressProjection はBindingと進捗の識別子・復元世代を検査し、草案、失敗、期限切れ、実行段階から状態を投影する。:355 の projectMapProjection はRoot、Repository、Version、Binding、草案、Runner等からダッシュボードと設定表示を構成する。前者は project-map-read-model-repository.ts:105 と同mapping:558、後者は project-dashboard-read-model-reader.ts:540,994 が利用する。Rustは map_repository_view.rs:146-216、browser_dashboard_maps.rs:13,82 および browser_baseline_analysis.rs:275 が相当する。map-analysis-reads.md の4条件では、進捗世代が一致すれば草案表示が一致し、異なると旧版の草案がRustから消える。復元操作そのものや直接URLでの草案編集・確定は未検証。
- 報告（未検証）: 【既存比較の範囲と差】map-analysis-reads.md は同一DBの654 GET条件を記録し、全応答一致387、差267。内訳はMap 147/178、設定107/325、ダッシュボード133/151で、差の件数は機能数ではない。analysis-repository-selection.md と analysis-repository-selection.tsv は91組×指定なし・各ID指定の273照会を記録し、明示ID182件は選択対象が一致、指定なし91件中14件で選択が異なる。指定あり28件も一覧順が異なる。旧Node localeCompareとRust側PostgreSQL照合順による差で、試験環境の照合順に限定される。通常の小文字UUIDにした96条件は一致した一方、ハイフンとアンダースコアを含む特殊IDで同時刻の解析記録を選ぶ32照会は差があった。
- 報告（未検証）: 【Map草案の保存形式の証拠と限界】map-wire-contract.md と map-wire-roundtrips.tsv は草案377入力について旧Runner再読込、旧Control Planeパーサー、Rust公開検証と変換を比較し、Rust検証受理128入力はJSON往復一致、残る249入力は拒否と記録する。例えば同TSV:2-4はschemaVersion省略・null・型違いを比較する。識別子に補助平面文字257〜512個を使う場合は旧パーサーが拒否しRust公開検証は受理する。これは草案入力と保存済み形式の再読込・型変換の証拠であり、Control PlaneのDB保存、権限、競合、POSTから保存までの同値性の証拠ではない。

## Follow-up

- なし
