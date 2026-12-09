# AWOP-09-21-C12-D1 実行Summary

- Worker: `coordinator`
- Attempt: 実機で検証済みのRust Runner 0.2.6のソース統合
- Outcome: `completed`
- Execution Repository: `runner`、`spec`
- Updated At: 2026-12-07T15:49:18Z

## 実行結果

実機導入時のビルド入力9ファイルを [Runner PR #74](https://github.com/awop-work/awop-runner/pull/74) で `main` の `70cb1faaa118e353cae825a7034acfd6b4cff652` に取り込んだ。通常のCLI利用可否通知と、0.2.6の版情報がGitで追跡できる。

## 変更Path

- runnerの `crates/awop-runner/src/runtime.rs`、`crates/awop-runner/src/runtime/cli_availability.rs`、`crates/awop-runner/src/runtime/status.rs`
- runnerの `crates/awop-runner/src/cli_adapters/availability.rs`、`crates/awop-runner/src/transport/message.rs`
- runnerの `Cargo.lock`、`crates/awop-runner/Cargo.toml`、`package.json`、`package-lock.json`
- specの `docs/migrations/rust/compatibility-matrix.md`

## 検証

- コミット前に、対象9ファイルと導入済み0.2.6のビルド入力がバイト単位で一致した。対象外の作業ツリー差分は取り込まなかった。 `cargo fmt --all -- --check` と `git diff --cached --check` は成功。
- PRの `6437c2e` でRust、Unit、Integration、未署名配布物の検証が成功した。マージした `70cb1fa` のGit treeは検証済み候補と同じ `2d7434c6f02f62d6eba8a007f5e7873cd6a76f2b`。親は `ac3e22e8`。[通常PRのCI](https://github.com/awop-work/awop-runner/actions/runs/47854057560)
- 署名・公証・Macへの導入、現セッションの利用可否を保存した実機結果は[既存のStaging記録](./20261207T145900Z-coordinator-staging-cli-availability-026.md)を採用した。新しいDMGの作成・アップロード・Macへの再導入は行っていない。

## Follow-up

- 一般Taskの限定実行、Finalizerの復旧、Codex実行中の停止と再接続はG1で追跡する。
