# AWOP-11-02-R2 実行Summary

- Worker: `coordinator`
- Attempt: 固定Runnerを使った合成初期解析のGitHub検証
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-12-07T11:53:39Z

## 実行結果

PR #179の `38a5020` に必要な5ファイルを重ね、検証用ブランチの `52dbf821783eb12c91b1d7574ec3861752704b22` を作成した。手動入力 `rust_synthetic_demo=true` のときに限り、合成初期解析のRust回帰を既存DBジョブで実行する。Runnerの入力は、PR #73を取り込んだ `ac3e22e8b25012547f91e5045f4f08b948560988` に固定した。[GitHub Actions](https://github.com/awop-work/awop-control-plane/actions/runs/47814544822)は実行中。

## 変更Path

- `.github/workflows/ci.yml` と `.github/actions/run-rust-synthetic-demo/action.yml` — 既存DBジョブに固定Runner、合成試験、専用DBの作成・後片付けを接続した。
- `crates/awop-control-plane/src/bin/awop-db.rs` と `crates/awop-control-plane/src/browser_project_create.rs` — 合成HTTP試験が呼ぶ既存のRust DEMO作成コマンド。
- `crates/awop-control-plane/tests/initial_analysis_demo_http.rs` — 固定Demoと合成Sourceの既存Rust試験。CIは合成Sourceを選択する。

## 検証

- ローカルの専用PostgreSQLで `awop-db apply-local` により81件のMigrationを適用した。合成初期解析1件が成功し、失敗・スキップは0件。試験終了後に同じコンテナで `awop_demo` を再作成できることと、コンテナの削除を確認した。
- `cargo fmt --all -- --check`、`cargo clippy --workspace --all-targets --locked --offline -- -D warnings`、`git diff --check`、YAMLの構文解析とBashの構文検査が成功した。
- [Workerの実行Summary](./20261207T114041Z-slot-1-attempt-03.md)の接続を確認した。公開候補はPR #179の90分のジョブ設定を保持し、一時ディレクトリの削除をジョブ用のパスに限定した。

## Findings

- 最小差分レビューでは正式Ticketの参照先が欠けていたため、`AWOP-11-02-C1` と `AWOP-11-02-R2` の本文を直接照合した。固定Demoのローカル受入と合成SourceのCI回帰は別の条件である。
- 既定の通常PRは従来の経路を使う。Runner用の読み取りキーを使う追加処理は手動入力が有効な場合に限る。

## Follow-up

- GitHub上でRunnerの取得、無署名Bundleの作成、合成試験1件の成功と既存DB試験を確認する。旧必須CIの切替はその結果に基づいて行う。
