# AWOP-09-22-C3 Rust 版タスク受領・再開

- 実行担当は Coordinator。実行 Repository は `awop-runner`。2026-11-25 UTC の作業ツリーに反映した。
- `crates/awop-runner/src/{main.rs,runtime.rs,runtime/status.rs,runtime/task_cli.rs,transport/cli_task_read.rs,state/cli_task.rs}` で `task receive` と `task resume` を所有者限定ソケットから既存 v1 Claim API に接続した。再開時は同じ Runner 所有者・Project・Task・復元世代の保存情報から前回実行 ID を補える。受理された結果は、旧 Runner と同じ SQLite 書き込みロックを使って通知履歴とともに保存する。
- `cargo test --workspace --locked --offline` は同一ソースの使い捨て環境で 200 件成功、3 件除外。所有者限定ソケットの引数受け渡し、現行 Session が変わった場合の拒否、旧 SQLite ロックとの競合時の保存保護を確認した。Runner 作業ツリーで `cargo fmt --all -- --check` と `git diff --check` が成功した。
- 出荷構成では実行ホストが必要なため、受領・再開の実送信はまだ有効化されていない。`task watch` の状態変換は単体検証まで。監視の継続配信、対話回答、実行ホストとの結合検証が残る。
