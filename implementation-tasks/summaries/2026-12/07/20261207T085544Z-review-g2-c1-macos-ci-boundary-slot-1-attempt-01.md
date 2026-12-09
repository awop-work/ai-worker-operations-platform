# review-g2-c1-macos-ci-boundary 実行Summary

- Task: review-g2-c1-macos-ci-boundary
- Worker: slot-1
- Attempt: 0ad62a0a-20a1-483f-a382-c50bf5a32bed
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-07T08:55:44.489Z

## 実行結果

読み取り専用の比較により、既存CIを維持しつつmacOS上の独立ジョブで2ケースを順に実行する構成を提案する。実行に必要な入力と権限は既存CIだけでは揃わず、Runnerの完全な固定revisionとAnalyzerの実行時依存も未確定。

## 変更Path

- なし

## 検証

- 指定されたTicket、前回Summary、CI、Action、Rust試験・ProcessGroup・build script・Cargo.lockの静的照合: 実施。コード実行、DB試験、外部接続、資格情報の読取り、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 【観測：OS】Runner子テストは実GitとInstalledAnalysisを使う（runner/crates/awop-runner/src/runtime/initial_analysis_demo_test.rs:91）。ProcessGroupは非macOSでleader・group観測をunsupportedとし、macOSではidentity起動に非rootとprocess limitを要求する（runner/crates/awop-runner/src/process/supervisor.rs:203、:487）。したがって対象の実経路は非rootのmacOSで実行する。Runnerの現行CIとbuild scriptはmacOS ARM64を指定する（runner/.github/workflows/ci.yml:18、runner/scripts/build-runner.sh:6）。
- 報告（未検証）: 【観測：bundle】runner/crates/awop-runner/src/runtime/initial_analysis.rs:60-86が直接検証するのは、実在する*.app/ContentsのResources/node/bin/nodeとResources/analyzers/typescript/bridge.jsであり、nodeには実行権限が必要。子テストはsupervisorをNoneにしてこのbridgeを使う。形式上は署名の検証を行っておらず、Runner CIはunsigned distributionの同じ2パスを実行する（runner/.github/workflows/ci.yml:137-168）。bridgeのimport先など実行時に必要な追加ファイルの完全な集合は指定範囲だけでは確定できないため、検証済みdistributionのResourcesを同一ジョブ内で使うのが安全。
- 報告（未検証）: 【観測：Control Plane CI】control-plane/.github/workflows/ci.yml:20-112の必須checkはrust_contractの成功に依存する。rust_contractは既存Rust検証と隔離PostgreSQLを持つが、initial_analysis_demo_httpのignored 2件にRunner実行ファイル、bundle、固定Demo checkoutを供給していない。既存project_creation_http用のawop_demoは使用済みになるため流用できない。
- 報告（未検証）: 【観測：旧手動CI】control-plane/.github/workflows/ci.yml:304-343と.github/actions/setup-request-intake-runner/action.yml:18-70は、手動ジョブでRunner 3f9286406fd7cec246f4add53b7a92b2e97e5420とProtocol 11c5bc6ea5aac5b6b335536417daa01259e966beを使うNode製のrequest-intake入力を構築する。これは今回のRust子テスト実行ファイルやAnalyzer bundleではない。その読み取り権限を新ジョブへ転用できるという証拠もない。別の手動database_gatesも今回の入力を供給しない（control-plane/.github/workflows/ci.yml:350-391）。
- 報告（未検証）: 【観測：Runner CI】runner/.github/workflows/ci.yml:68-98はRustのbuild・通常test、:137-168はunsigned distributionの構築とbridge実行を行うが、今回のignored子テストをControl PlaneのDB試験へ接続しない。runner/.github/workflows/runner-release.yml:18-22、:161-179は別の保護された署名・配布経路であり、今回の回帰の前提にする必要は確認できない。
- 報告（未検証）: 【観測：固定入力】固定Demoはcommit 504a6944aec65b5cf4e03c5cf47ed052c132bc58の実Git解析を要求し、合成Sourceは別の回帰である（spec/implementation-tasks/11-release-plan/tickets/AWOP-11-02-C1-local-demo-initial-analysis.md）。合成側は自前でGit repositoryを生成しcommit b075edd39ccf290512ad3d4d66975d544248bca0を検証する（control-plane/crates/awop-control-plane/tests/initial_analysis_demo_http.rs:97-100、:458）。Runner Cargo.lockのc0fc610e8af889464bf0ee57324ffeb65b0a00d8はProtocol revisionであり、Runner revisionではない（runner/Cargo.lock:47-49）。
- 報告（未検証）: 【提案】既存必須checkと旧手動ジョブを変更せず、承認済みのmacOS ARM64非root環境に独立した回帰ジョブを設ける。同一ジョブ内で固定されたControl Plane・Runner・Protocolと検証済みAnalyzer Resources、コンパイル済みRunnerテスト実行ファイルを用意し、固定Demoと合成Sourceをそれぞれ個別の新規fixture directoryおよび新規移行済みDBで順に実行する。両テストはDB名を/awop_demoに固定しているため、別の隔離PostgreSQLサービスを使うか、所有するサービス内でケース間に当該DBを作り直す必要がある（control-plane/crates/awop-control-plane/tests/initial_analysis_demo_http.rs:102-131）。既存project_creation_httpのDBは触らない。各テストの非skip成功を個別に判定し、固定Demoの成功を合成回帰と区別する。
- 報告（未検証）: 【未解決】新ジョブの実行対象イベントと必須Gate化の要否、macOSホストとDocker利用、Runner・Protocol・固定Demoの取得元とジョブ単位の読み取り権限、対応する完全なRunner commit、NodeとAnalyzer依存の固定・供給方法は承認または追加証拠が必要。既存keyの権限転用、署名資格情報、CI Artifact uploadを前提にはできない。

## Follow-up

- 対象Runnerの完全なcommit SHAと、そのrevisionでのAnalyzerの実行時依存・固定Node入力を特定できる資料を提示する。
- 提案ジョブで利用するmacOS環境およびRunner・Protocol・固定Demoの取得元、対象と操作範囲を確定し、必要な外部サービスへの読み取りを承認する。
