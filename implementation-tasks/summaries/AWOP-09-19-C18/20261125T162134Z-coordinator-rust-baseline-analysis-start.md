# AWOP-09-19-C18 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-25T16:21:34Z

## 実行結果

Rust ローカルプレビューに初期解析準備の GET と、初回解析・Code Graph 再解析の POST を反映。Project Admin、Repository、接続中 Runner、許可、利用可能な CLI と既存 Map の版を保存前に照合する。解析 Binding は Runner の受取口が読む DB に保存し、同じ依頼は既存 Binding を使う。

## 変更Path

- `crates/awop-control-plane/src/{automatic_analysis,browser_baseline_analysis,browser_baseline_analysis_start,browser_maps,http,lib,map_read,map_repository_view}.rs`
- `README.md`

## 検証

- `cargo clippy --workspace --all-targets --locked --offline -- -D warnings` が成功。
- `cargo test --workspace --locked --offline` の通常テストが成功。
- 今回追加した Browser 開始と再解析経路の DB 試験、実 Web、実 Runner との統合試験は未実施。

## Findings

- 旧版の `baseline-analysis` API、`project-dashboard-read-model-reader.ts`、`analysis-binding-repository-store.ts` と既存 Runner 初期解析の受取・進捗・Draft 保存契約を参照した。

## Follow-up

- 既存データからの再解析、同時開始、保存済み Draft 再開を専用 DB で実行する。
