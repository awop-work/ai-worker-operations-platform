# AWOP-09-19-C11-D0-R1 Rust Runner の Finalizer 結果再送

- Worker: Coordinator
- Attempt: 固定 v2 通信と再送の接続
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-25T06:06:57Z

## 実行結果

固定 v2 の Finalizer claim と結果配送の通信関数を用意し、常駐サービスから既存 Journal の未通知結果を再送する。コマンドと結果、元のセッション、世代、保存時の本文ダイジェストを検査する。Control Plane の受理または重複確認を受け、同じ元の結果が現在も保存されている場合だけ通知済みにする。

## 変更Path

- `crates/awop-runner/src/transport/finalizer.rs`、`transport/production.rs`
- `crates/awop-runner/src/runtime.rs`、`runtime/installed_finalizer.rs`

## 検証

- `cargo test -p awop-runner --locked --offline --lib finalizer` は9件通過。必須の理由コード付き拒否、受理と重複、同一セッションの再送、セッション交代とダイジェスト不一致の拒否を確認した。
- Worker の現行 Report は妥当な拒否応答が未検証のため変更要求とした。Coordinator が固定 schema を読み、`reasonCode` を含む応答を追加検証した。

## Follow-up

- 新規 Finalizer の Worktree 所有者、状態・内容ダイジェスト確認、Commit／Push／Draft PR の実行接続と、終端結果が不明な場合の再観測は未完了。既存の未通知結果だけを常駐処理の対象とする。
