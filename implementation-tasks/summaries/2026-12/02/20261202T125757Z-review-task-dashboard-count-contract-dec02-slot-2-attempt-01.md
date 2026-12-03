# review-task-dashboard-count-contract-dec02 実行Summary

- Task: review-task-dashboard-count-contract-dec02
- Worker: slot-2
- Attempt: 5d0c8060-2ae6-4aba-b15d-b9734eac31b6
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T12:57:57.295Z

## 実行結果

固定版 26d9455 と 81a55d6 の対象ソースを読み取り、実行時 export 30 宣言を境界定数9件と選択列21件に分類した。通常の製品入口と単独利用の境界、既存比較の到達範囲を確認したが、一覧出力の各件数上限と全選択列の意味的同等性は未確認。

## 変更Path

- なし

## 検証

- git show / git grep / git ls-tree at 26d9455 and 81a55d6; scoped rg of parity documents: 読み取りのみ。両 commit は control-plane に存在。比較資料は spec リポジトリのローカル HEAD 5745daea6056a689a71450e2ec438f8c9a3c7500 を参照。テスト実行なし。

## Findings

- 報告（未検証）: 観察 — 対象の src/control-server/persistence/project-dashboard-read-model-selects.ts は実行時 export 30件。SAFE_IDENTIFIER_MAX_LENGTH=512、SAFE_TEXT_MAX_LENGTH=8192 と、TASK_DISPLAY_STATE_VALUES、HUMAN_GATE_STATUS_VALUES、ARTIFACT_BODY_STATE_VALUES、MAP_VERSION_STATUS_VALUES、INITIAL_ANALYSIS_BINDING_STATUS_VALUES、MAP_READ_DRAFT_STATUS_VALUES、CURRENT_EXECUTION_STATUS_VALUES の状態集合7件。型 export は実行時 export に含めない。source-units.tsv:373 と source-symbol-uses.tsv:1755 が列挙と利用先を記録する。
- 報告（未検証）: 観察 — Task 状態は crates/awop-control-plane/src/browser_dashboard.rs:143 の TaskRow::build、Gate 状態は browser_dashboard_details.rs:178 の human_gates、現在の Execution 状態は browser_dashboard_execution.rs:56 の SQL に対応する。残る Artifact body、Map version、Analysis binding、Draft の状態は browser_dashboard_details.rs、browser_dashboard_maps.rs と map_read／map_repository_view の投影・SQLに分散するため、定数の存在だけでは拒否条件の同等性を証明できない。
- 報告（未検証）: 観察 — 選択列21件は TASK／PROJECT、EXECUTION／RUNNER_BINDING／RUNNER、GATE／USER／MEMBERSHIP／PROJECT_ROLE_PERMISSION、FINALIZER_COMMAND／ARTIFACT／EVIDENCE、MAP_CHANGE_SET／REPOSITORY／MAP_ROOT／MAP_VERSION／ANALYSIS_BINDING／BASELINE_DRAFT／REPOSITORY_RUNNER_BINDING、PROJECT_PROVIDER_PERMISSION／RUNNER_PROVIDER_PERMISSION に分かれる。対応候補はそれぞれ browser_dashboard.rs:315,466、browser_dashboard_execution.rs:104、browser_dashboard_details.rs:14,93,178,281、browser_dashboard_map_approval.rs:69、browser_dashboard_maps.rs:13 とその map_read／map_repository_view 呼出。SELECT と Rust の PgRow・TaskRow・Value の投影は1対1の型対応ではなく、SQL の結合・フィルタ・派生値を含めた比較が必要。後者2つの provider permission SELECT は source-symbol-uses.tsv で旧本体からの直接値参照がない。
- 報告（未検証）: 観察 — 既存の dashboard-task-text-and-states.tsv は Task 7状態、Gate 5状態、タイトルと概要の8192／8193 UTF-16単位を比較し、APIルートや単位表記で旧200・Rust503を記録する。map-repository-display-inputs.tsv は dashboard と初期解析設定を分け、baseBranch 4097単位で dashboard は一致、setup は旧200・Rust503と記録する。これらは全フィールドまたは全状態集合の網羅的比較ではない。
- 報告（未検証）: 観察 — 対象 selects.ts 自体に一覧件数上限の export はない。旧 reader は findMany で行を集め、Rust は browser_dashboard.rs:466 の task_rows などで fetch_all し、最終出力を browser_dashboard.rs:456 で schema 検証する。LIMIT 1 は browser_dashboard_maps.rs:18,50,73 の選択や browser_dashboard_execution.rs:60 の最新候補選択に使われており、一覧全体の件数上限とは区別する。
- 報告（未検証）: 観察 — 既存 dashboard-map-approval-evidence-limits.tsv は mapChangeApproval の evidence 256件で双方 HTTP 200、257件で旧503・Rust200かつ Rust の承認欄が非表示と記録する。この証拠を dashboard 全一覧の件数同等性には拡張できない。
- 報告（未検証）: 観察 — 通常製品入口では Rust の GET dashboard／task が browser_dashboard.rs:291 から認証・ProjectView 認可、Repeatable Read、SQL 投影、schema 検証を経る。旧側は project-dashboard-read-model.ts:29 の readDashboard／readTask が projection reader を呼ぶ。単独利用では旧の定数と Prisma SELECT object は import 可能だが、Rust の対応処理は主に内部関数・SQL・型であり、同じ独立した公開 export の存在は確認できない。製品 HTTP の比較結果を単独利用の互換性とみなせない。

## Follow-up

- 未確認 — 出力欄 tasks、runners、humanGates、各 task の dependencies、artifacts、evidence、validationResults、および mapChangeApproval.evidence について、固定 protocol schema の maxItems 名・値と、旧単独 read model／旧 HTTP／Rust HTTP それぞれの上限直前・上限・超過時の結果を確認する。特に mapChangeApproval.evidence の256件は既存比較済みだが、他の一覧に同じ上限があるとは判断できない。
- 未確認 — Artifact body／Map version／Analysis binding／Draft の各状態と、PROJECT_PROVIDER_PERMISSION・RUNNER_PROVIDER_PERMISSION を含む選択列の各出力欄について、Rust SQL・型・フィルタとの列単位対応と既存比較の有無を追加照合する。
