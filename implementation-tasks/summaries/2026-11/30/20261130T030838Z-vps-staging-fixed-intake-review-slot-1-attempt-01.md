# vps-staging-fixed-intake-review 実行Summary

- Task: vps-staging-fixed-intake-review
- Worker: slot-1
- Attempt: 38da1d80-9709-4ee0-a025-c44b7172eba4
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T03:08:38.282Z

## 実行結果

ローカル Rust ソースでは、確定 Map のない既存登録リポジトリの SHA を直接更新する通常操作と、モデルを呼ばずに固定内容の承認待ち契約を作る通常操作は確認できなかった。新規登録・再登録、Runner による契約案生成、依頼者承認、Map 確定から READY への経路はあるが、実際の Staging 状態や権限は未確認。ファイル変更なし。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git rev-parse --verify f72d5ef1^{commit}; git diff --quiet f72d5ef1 -- relevant source files: HEAD は 3dc0c73554354d78095da29ef63d72f339b6bad8。基準 f72d5ef1 はローカルに存在し、登録・SHA 更新・受付・承認・初期計画・Map 確定の主要確認ファイルに差分なし。チェックアウトには別途変更と固定デモ関連の未追跡ファイルがある。
- 指定範囲の Rust ソースおよび staging-g1-demo.md の読み取り: 静的調査のみ。ネットワーク、VPS、DB、テスト実行は行っていない。

## Findings

- 報告（未検証）: 観測: browser_repository_register::handle は POST /api/projects/{projectId}/settings で PROJECT_ADMIN と CSRF を要求し、リモートの基準ブランチを検証して register が取得 SHA を新規行へ保存する。既存の ACTIVE 登録は競合となる。登録済み SHA の通常更新ではない（crates/awop-control-plane/src/browser_repository_register.rs:30、:106、:132、crates/awop-control-plane/src/browser_runner_settings.rs:24）。
- 報告（未検証）: 観測: 既存行の current_commit_sha を更新する確認済み経路は map_incremental_application::publish から write::advance。lock_current は現在の Map、Map change set、対象 Task、現行復元世代、および登録 SHA と Map SHA の一致を要求するため、確定 Map がない場合には進められない（crates/awop-control-plane/src/map_incremental_application.rs:62、:95、crates/awop-control-plane/src/map_incremental_application_write.rs:190）。不足しているのは、Map 未確定の既存登録について正規の認可・検証を経て基準 SHA を更新する操作。
- 報告（未検証）: 観測: PROJECT_ADMIN による無効化と再登録は別の登録を作る経路だが、無効化は有効な Runner binding、実行・lease・予約などがあると競合し、再登録では新しい repository ID が作られる。既存登録の SHA 更新と同等とは確認できないため、状態・影響を調べずに実行する次の一手とはしない（crates/awop-control-plane/src/browser_repository_disable.rs:22、:46、crates/awop-control-plane/src/browser_repository_register.rs:132）。
- 報告（未検証）: 観測: Map の前提では、登録 SHA に対応する解析を開始し、Runner 所有者の権限と repository binding を満たした解析結果から baseline draft を作る。最初の明示的な操作は POST /api/projects/{projectId}/baseline-analysis、確認は PROJECT_ADMIN による baseline draft の Confirm。publish は登録 SHA と解析 SHA などを照合する（crates/awop-control-plane/src/browser_baseline_analysis.rs:28、:381、crates/awop-control-plane/src/browser_baseline_analysis_start.rs:40、crates/awop-control-plane/src/baseline_draft_edit.rs:295、crates/awop-control-plane/src/baseline_map_publish.rs:402）。自動解析の発行経路もあるが、候補 Runner と権限などの条件がある（crates/awop-control-plane/src/automatic_analysis.rs:125、:168、:254）。
- 報告（未検証）: 観測: Browser の POST /api/projects/{projectId}/requests は空の REQUEST_INTAKE を作成する。Runner 会話の start/send は入力を会話コマンドにし、runner_conversation_contract_draft::apply は Runner が返した CONTRACT_DRAFT を検証して immutable version を保存し AWAITING_REQUESTER_APPROVAL にする。指定範囲で、依頼者が固定契約を直接投入して同状態にする通常 API は確認できなかった（crates/awop-control-plane/src/request_mutations.rs:253、crates/awop-control-plane/src/request_conversation_cli_write.rs:96、:145、crates/awop-control-plane/src/runner_conversation_contract_draft.rs:27）。したがって、モデルを使わない決定的な pending 契約の作成は確認済み機能ではなく、その正規の作成操作が不足している。
- 報告（未検証）: 観測: 依頼者自身は POST /api/projects/{projectId}/requests/{requestId}/approval で、現在の契約 version と request version、認可、利用可能な会話 Runner などを満たして承認する。承認後の Runner 結果は初期計画の証拠・現行 Map を検証し、成功時に Task と plan を READY に保存する。承認だけで READY が保証されるわけではない（crates/awop-control-plane/src/request_approval.rs:137、crates/awop-control-plane/src/request_initial_plan_proof.rs:41、:141、crates/awop-control-plane/src/request_initial_plan_store.rs:20、:259）。
- 報告（未検証）: 観測: 未追跡の docs/dev/staging-g1-demo.md と staging_demo_postgres.rs は固定デモの前提と fixture を示すが、fixture は契約・承認・Task を直接挿入するため、通常 intake の存在を証明しない。署名済み receipt の詳細は指定どおり本調査の対象外。

## Follow-up

- 最小の次工程: 実環境を操作する担当者が、対象登録の現在 SHA、Map、Runner binding と依頼者・PROJECT_ADMIN の権限を正規の読み取り画面で確認する。今回それらの実状態は確認していない。
- 既存登録の SHA が目標と異なり Map がない場合は、正規の SHA 更新操作の設計・実装を検討する。別途、モデルを呼ばず固定内容から承認待ち契約を作る正規操作が必要かを要件で確定する。再登録は ID と既存関連への影響を評価してから判断する。
