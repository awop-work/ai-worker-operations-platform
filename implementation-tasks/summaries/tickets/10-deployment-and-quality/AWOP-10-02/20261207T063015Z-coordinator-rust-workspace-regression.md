# AWOP-10-02 実行Summary

- Worker: Coordinator
- Attempt: Rust移植候補の配布前回帰
- Outcome: partial
- Execution Repository: control-plane、runner、spec
- Updated At: 2026-12-07T06:30:15Z

## 実行結果

Control PlaneのAPI一覧とRunnerの配布検証に残っていた旧Protocol固定値を、両Repositoryが参照する `c0fc610` にそろえた。Control Planeの実ルーターと一覧の98操作が一致し、配布マニフェストが参照するOpenAPI 17ファイルのハッシュも一致した。既存の移植差分に限って整形し、Control PlaneのCIと同じClippyを通した。

## 変更Path

- control-planeの `crates/awop-control-plane/contracts/operations.json`、`crates/awop-control-plane/tests/http_contract.rs`、Rustの既存移植差分。
- runnerの `crates/awop-runner-release/src/verify.rs`、`crates/awop-runner/src/config.rs`、Rustの既存移植差分。
- specの `docs/migrations/rust/compatibility-matrix.md`。

## 検証

- `cargo test --workspace --locked --offline --no-fail-fast` はControl Planeが168件成功、既定の対象外52件、Runnerが355件成功、既定の対象外7件。失敗は両方0件。RunnerのUnixソケットとプロセス停止の試験はmacOSのネイティブ環境で確認した。
- `cargo fmt --all -- --check` は両方成功。Control Planeの `cargo clippy --workspace --all-targets --locked --offline -- -D warnings` も成功。最後に修正したCLIとBrowser認証のテストターゲットは再検証し、CLIの2件が成功した。
- 隔離PostgreSQLに80件のMigrationを適用し、Finalizer復旧後の手動再開と初期Plan・Queue・競合情報の一括保存を確認した。2件が成功し、試験専用コンテナとメモリ領域は実行後に削除した。
- 配布候補を検証したソース・テスト・契約・Migration・Cargo入力が、登録済みの両作業ツリーとバイト単位で一致した。

## Findings

- Control Planeの配布マニフェストとRunner配布検証が旧Protocolを参照していた。両方を修正し、今回のControl PlaneのClippy指摘も既存の移植差分内で解消した。
- Runnerにも補足で厳格なClippyを適用したところ、既存の未使用コードなどの警告で失敗した。現行Runner CIのRustジョブは整形、テスト、Release Buildを実行する。
- R1の実Git参照の観測と、Control Planeでの認証付きCONFIRM保存は、個別の試験で確認済み。同一実行の証拠がなく、レビュー報告は差し戻した。[R1の現行ソースと試験の確認](../../../2026-12/07/20261207T060719Z-review-g2-finalizer-recovery-integrated-proof-slot-1-attempt-01.md)

## Follow-up

- 今回の候補でのGitHub Actions、Linux配布物の再現性、macOS署名・配布検証、Staging稼働確認。
- 同一実行でRunnerのR1読取観測からControl Planeの実DB保存までを確認する。G1の署名済みRunnerとVPSによる一般Taskの実機受入は保留。
