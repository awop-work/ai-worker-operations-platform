# review-g2-c1-rust-regression-ci-inputs 実行Summary

- Task: review-g2-c1-rust-regression-ci-inputs
- Worker: slot-1
- Attempt: 2ba1610f-3a72-4ba8-b45f-916705e1833c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-07T06:36:48.663Z

## 実行結果

指定ソースを照合した限り、既存CIの権限と入力だけで固定Demo・合成SourceのRust試験を接続できる経路は確認できなかった。必須Rustジョブには隔離DBの仕組みがある一方、両試験に必要なRunnerのテスト実行ファイルとAnalyzer bundleの取得経路が示されていない。固定Demoにはさらに固定Commitのcheckoutが必要。Runner側の試験本体は指定read scope外のため、Analyzerの内部構成と必要Runner revisionの完全な照合は未了。

## 変更Path

- なし

## 検証

- 指定されたCI、Rust試験、Runner scripts、Ticket、Summaryの静的確認: 実施。コード・テストの実行、DB・外部サービスへの接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 【試験入力】control-planeのcrates/awop-control-plane/tests/initial_analysis_demo_http.rs:79-115、:270-294では、両ケースがignoredで、空の絶対ディレクトリAWOP_FIXED_DEMO_FIXTURE、loopback上の新規移行済み専用DB awop_demoを示すAWOP_DEMO_TEST_DATABASE_URL、Runner App Contentsを示すAWOP_FIXED_DEMO_BUNDLE、Runnerのコンパイル済みテスト実行ファイルAWOP_FIXED_DEMO_RUNNERを要求する。awop-dbはCargoのCARGO_BIN_EXE_awop-dbから呼び出し、DB URL・owner・project名を子プロセスに設定する。各ケースには別の新規DBとfixture directoryが必要。
- 報告（未検証）: 【固定Demo】同試験:97-100、:274-277はAWOP_FIXED_DEMO_SOURCEを要求し、期待Commitは504a6944aec65b5cf4e03c5cf47ed052c132bc58。正式Ticket implementation-tasks/11-release-plan/tickets/AWOP-11-02-C1-local-demo-initial-analysis.mdも同じ固定Commitの実Git解析を受入条件とし、合成回帰を固定Demoの受入Evidenceの代用としていない。
- 報告（未検証）: 【合成Source】同試験:100、:406-475は10ファイルをfixture内に作成し、ローカルGitでSHA-1、main、固定日時・author・messageを使ってCommit b075edd39ccf290512ad3d4d66975d544248bca0を検証する。originの設定は行うが、この箇所にremote取得はない。両ケースはRunner子プロセスにfixture、source、bundle、期待Commitを渡し、produces_demo_draft_from_control_plane_claimをignored指定で呼ぶ。
- 報告（未検証）: 【必須Rustジョブ】control-planeの.github/workflows/ci.yml:30-112、:185-226は自Repositoryをcheckoutし、Protocol専用deploy keyでCargo依存を取得した後offlineでbuild・testする。PostgreSQLは.github/actions/setup-database-integration/action.ymlでpostgres:16-alpineの隔離サービスを作り、移行済みawop_cp_fixtureからawop_demoを作成して別のproject_creation_http試験に使用する。initial_analysis_demo_httpのignoredケース、Runner fixture、Analyzer bundle、固定Demo checkoutを供給する記述はない。既存awop_demoは別試験で使われるため、そのまま再利用せずケースごとに新規作成する必要がある。
- 報告（未検証）: 【旧手動DBジョブ】.github/workflows/ci.yml:350-391のdatabase_gatesはworkflow_dispatch専用で、現在のControl Plane checkout、Protocol依存、NodeのDB試験成果物とPrisma移行済みDBを供給する。Runner、Analyzer bundle、固定Demo checkoutの供給は確認できない。別の手動request_intake_database_gateは同ファイル:304-343と.github/actions/setup-request-intake-runner/action.ymlによりRunner commit 3f9286406fd7cec246f4add53b7a92b2e97e5420をRunner専用読み取りkeyでcheckoutし、Protocol 11c5bc6ea5aac5b6b335536417daa01259e966beを検証してNode runtimeをbuildする。これはRustテスト実行ファイルやAnalyzer bundleの供給ではない。
- 報告（未検証）: 【RunnerとAnalyzer】runnerのscripts/build-runner.shはmacOS Apple Siliconを要求し、Rust Runnerとxtask、TypeScript Analyzer、Swift native inputsをbuildする。scripts/runner-release.shはAnalyzer、TypeScript、Node runtime等からunsigned distributionを組み立てる。ただしこのローカルscriptの存在は、必須RustジョブにRunner checkoutや必要依存・bundleが供給される証拠にはならない。Summaryは局所成功時のRunner依存固定をc0fc610と記すが、完全なCommit SHAや当該checkoutの取得権限は指定範囲から確定できない。
- 報告（未検証）: 【提案】入力の取得権限とバージョンが確定した後、.github/workflows/ci.ymlのRust DB段階で、各ケースに新規awop_demoと新規fixture directoryを順に用意し、必要なRunnerテスト実行ファイル・Analyzer bundle・固定Demo checkoutを明示的に渡して各ignored試験を個別実行する構成を検討できる。合成ケースもRunnerとbundleを必要とするため、合成Gitの自己生成だけでは接続できない。既存の取得鍵を別ジョブへ転用できるとは仮定しない。
- 報告（未検証）: 【未確認】指定されたcontrol-planeのprisma/seedsとrunnerのcrates/awop-runner/src/binは存在しなかった。Runner試験本体や依存固定ファイルはread scope外であり、bundle内の正確なファイル要件、完全なRunner revision、CI環境での取得可能性は確認していない。

## Follow-up

- Runnerの該当テスト本体、Cargo.lock、Analyzerのbundle要件、および使用する完全なRunner Commitを確認できるread scopeを指定する。
- 固定Demo checkoutと、対象Runnerテスト実行ファイル・Analyzer bundleについて、CIで承認済みの取得元とジョブ単位の読み取り権限を確認する。
