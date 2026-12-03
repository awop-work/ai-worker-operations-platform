# AWOP-05-09-C2 Rust Runner の再接続と取消し後の整理

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-25T11:51:41Z

## 実行結果

再接続時は新しい Session の認証結果、旧実行の停止、Checkpoint、Git、Journal を照合する。再開要求の操作 ID を送信前に記録し、同じ Session で応答を再取得できる。取消し済みの Task は再開せず、上限まで整理できなければ `PAUSED` と `CANCEL_CLEANUP_FAILED` を維持する。所有者による手動再試行で `DISCARD_PENDING` を記録し、Worktree を保持したまま Checkpoint を退避する。新規受付は既存の可用性確認を経る。

## 変更Path

- `crates/awop-runner/src/recovery/`
- `crates/awop-runner/src/runtime/{commands,recovery_session,status,task_cli}.rs`
- `crates/awop-runner/src/transport/cli_task_read.rs`

## 検証

固定 Protocol を使った Rust ワークスペースのオフラインテストが成功。合成応答と一時 Git リポジトリで、古い Session、停止未証明、Git 差し替え、別操作 ID の再送、取消し時の自動再開を拒否し、手動再試行後も Worktree が残ることを確認した。

## Findings

公開 v1 の TaskRead と Claim の応答を使用する。送信済み操作の応答を再取得する際は、書き込み済みの操作 ID と認証済み Session を照合する。

## Follow-up

実 Control Plane との統合検証は今回の作業範囲外。
