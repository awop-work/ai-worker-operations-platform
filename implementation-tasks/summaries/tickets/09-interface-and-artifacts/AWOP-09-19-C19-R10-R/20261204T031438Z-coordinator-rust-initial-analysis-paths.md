# Rust Runner 初期解析のパス互換 実行Summary

- Task: AWOP-09-19-C19-R10-R
- Worker: Coordinator
- Attempt: 手動検証
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-04T03:14:38Z

## 実行結果

拡張子に長いs（U+017F）が含まれるソースを旧Runnerと同様に解析し、コードグラフに元のパスを保存する。`A:notes.md` のようなGit上の名前をMapのファイル一覧に載せる。CodeGraphではドライブ接頭辞付きのパスを拒否し、Gitのソース読取も従来どおり拒否する。

## 変更Path

- `crates/awop-runner/src/analysis/draft.rs`
- `crates/awop-runner/src/analysis/git_snapshot.rs`
- `crates/awop-runner/src/analysis/legacy_typescript.rs`

## 検証

- 旧Runner `84ab9b8` の拡張子判定をNodeで実行し、`tſ`、`tſX` の受理と `tß` の拒否を確認した。既存の同梱用解析bridgeで、`tſ` ファイルの関数と元のファイル名を取得した。
- `cargo test --locked --offline -p awop-runner --lib analysis::` は19件成功。Gitの読取対象、Mapの一覧、CodeGraph制約、絶対パスと親ディレクトリの拒否を確認した。対象の整形と `git diff --check` は成功。

## Findings

- ProtocolのDraftのパス規約とCodeGraph v1のパス規約に従い、用途ごとに検査した。
- ローカルの条件付き互換性差は、当初30項目のうち21項目が残る。初期解析のパスに関する1項目、個別条件2件を確認した。

## Follow-up

- 署名済みRunnerとStagingの配布版で受け入れる。
