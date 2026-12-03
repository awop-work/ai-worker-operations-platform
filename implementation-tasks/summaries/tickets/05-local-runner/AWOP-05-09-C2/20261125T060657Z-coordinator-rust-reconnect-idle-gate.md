# AWOP-05-09-C2 Rust Runner の再接続時の受け入れ判定

- Worker: Coordinator
- Attempt: 空の Checkpoint と Journal の確認
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-25T06:06:57Z

## 実行結果

旧版の空状態の照合と同様に、Checkpoint が空でも、前回の処理が終端状態に達していることを確認する。通知状態を保存する Git 操作は通知済みになるまで新しい Task の受付を閉じる。実行中の Task の停止処理と、独立した Remote Cancel 処理は引き続き進行できる。

## 変更Path

- `crates/awop-runner/src/recovery/reconnect.rs`
- `crates/awop-runner/src/runtime.rs`、`runtime/execution.rs`

## 検証

- `cargo test -p awop-runner --locked --offline --lib recovery::reconnect` は2件通過。非終端、未通知の Git 操作、通知済みの状態と、既存のセッション境界を確認した。

## Follow-up

- 有効な Checkpoint がある場合の所有者照合、再開の起動、取消し整理は、確認済みの元の実行と Worktree を必要とする。現行の常駐処理では新しい Task を受付不可にする。
