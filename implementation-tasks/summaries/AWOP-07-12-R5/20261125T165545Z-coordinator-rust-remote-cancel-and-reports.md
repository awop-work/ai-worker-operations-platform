# AWOP-07-12-R5 Rust移植の引継ぎ

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-25T16:55:45Z

## 実行結果

統合済みCancelのRevert結果と、別Snapshotから受け取るpost-Revert確認を移した。元Snapshot、変更ファイルのdigest、世代、Runner Bindingと確定結果を照合してからCancel終端を記録する。RunnerのGit操作報告は、直接監査へ記録する経路と、既存Safety Outboxから復旧するローカルWorkerを追加した。Git外部操作はRunnerの責務のまま。

## 変更Path

- `crates/awop-control-plane/src/runner_remote_cancel_{result,revert,post_revert,terminal}.rs`
- `crates/awop-control-plane/src/integration_evidence.rs`
- `crates/awop-control-plane/src/git_operation_reports.rs`
- `crates/awop-control-plane/src/runner_{session,task_liveness}.rs`
- `crates/awop-control-plane/src/main.rs`

## 検証

- Clippyでワークスペースを確認した。post-Revertの二つの既存Manifest形式、別ファイルdigestの拒否、Git操作報告の結び付けをユニットテストで検証した。
- 新規経路の実PostgreSQLシナリオと実Runner統合は未実施。

## Follow-up

Finalizerの保留操作の再開、実行結果・安全停止結果の受付、Cancel・Liveness・Result常駐処理の残りを移す。
