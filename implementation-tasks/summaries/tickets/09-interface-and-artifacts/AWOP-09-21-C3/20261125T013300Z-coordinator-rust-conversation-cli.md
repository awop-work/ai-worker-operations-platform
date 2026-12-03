# AWOP-09-21-C3 Rust 版の会話 CLI

- 実行担当は Coordinator。2026-11-25 UTC に `awop-runner` の作業ツリーへ反映した。
- `crates/awop-runner/src/runtime/conversation_cli.rs` と既存の CLI ソケット・HTTPS 通信を接続した。`chat` の依頼作成と継続、開いている質問への回答、`conversation --command-json` と `--command-file` を扱う。作成や送信は一度だけ行い、以降は操作結果を照会する。
- `cargo test --workspace --locked --offline` は同一ソースの使い捨て環境で 205 件成功、3 件除外。現行 Session と登録所有者の照合、古い Session と別依頼の結果の拒否、既存の所有者限定ソケット上での振り分け、コマンドファイルの入力上限を確認した。Runner 作業ツリーで `cargo fmt --all -- --check` と `git diff --check` が成功した。
- 稼働中の Control Plane への送信、AI CLI を使う実会話、配布済み App からの結合検証は未実施。
