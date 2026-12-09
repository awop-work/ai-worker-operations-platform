# AWOP-09-19-C26 実行Summary

- Worker: `coordinator`
- Attempt: Runner 0.2.5のソース確定とPR
- Outcome: `partial`
- Execution Repository: `runner`
- Updated At: 2026-12-07T11:30:41Z

## 実行結果

Runnerの0.2.4 `d692e92` を基準に、通常起動のFinalizer復旧と初期解析の停止修正、合成初期解析回帰のRunner子テスト、0.2.5の版情報を9ファイルに限定した。PRのコミットは `b22b78b3fa9f15e1587889fa5b3768497d59e700`、treeは `02e5adb462699cb3d3736aef3e621a2cf951f771`。GitHubの[下書きPR #73](https://github.com/awop-work/awop-runner/pull/73)に反映し、[CI](https://github.com/awop-work/awop-runner/actions/runs/47810412385)の実行中を確認した。

## 変更Path

- `crates/awop-runner/src/runtime.rs`、`crates/awop-runner/src/cli_adapters/process_io.rs` — Finalizerの照合と初期解析の停止。
- `crates/awop-runner/src/config.rs`、`crates/awop-runner/src/runtime/initial_analysis.rs`、`crates/awop-runner/src/runtime/initial_analysis_demo_test.rs` — Protocol固定版の検査と初期解析回帰の子テスト。
- `Cargo.lock`、`crates/awop-runner/Cargo.toml`、`package.json`、`package-lock.json` — 0.2.5の版情報。

## 検証

- 基準版の597ファイルを作業ツリーの実ファイルと照合した。旧ブランチで未追跡表示だった基準版の10ファイルは内容が一致した。0.2.4のCI、配布workflowと3本の旧回帰を保持し、既に検証した未署名0.2.5のビルド入力192件は候補と一致した。
- `cargo fmt --all -- --check`、`cargo test --workspace --locked --offline -- --test-threads=1`、`git diff --cached --check` が成功した。Runner本体は334件成功、失敗0件、明示的な実機・子テスト6件は通常実行で未実施。
- 固定したソースのテストバイナリを `cargo test -p awop-runner --lib --no-run --locked --offline --message-format=json` で特定し、合成回帰が使う子テストが収集されることを確認した。
- 初回のローカル実行はサンドボックス内の並列設定でソケットを使う4件が失敗した。CIと同じ直列設定でOSのソケットを利用できる状態で再実行し、4件すべて成功した。

## Findings

- 旧作業ツリーのCI差分では `runner.temp` をジョブの `env` から参照していた。GitHubはその位置で `runner` をサポートしないため、基準版のステップ内での `RUNNER_TEMP`／`GITHUB_ENV` 設定を使った。[GitHub Actionsのコンテキスト仕様](https://docs.github.com/en/actions/reference/workflows-and-actions/contexts#context-availability)

## Follow-up

- PR #73のCI、署名・公証、Macの更新後にStagingでFinalizerと初期解析を確認する。合成初期解析のControl Plane側CIは、この子テストを含む固定版を使う。
