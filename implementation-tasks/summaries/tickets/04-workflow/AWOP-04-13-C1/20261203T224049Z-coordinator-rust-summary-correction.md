# AWOP-04-13-C1 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／通常Checkpointの公開結果APIの訂正
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T22:40:49Z

## 実行結果

認証付き `POST /api/runner/v1/messages` の同期処理と永続キューで、通常Checkpointの受領証、保存済みの元命令、結果を照合した。両経路でCheckpointと証跡が各1件保存され、Leaseが解放された。同じ結果の再送は204、内容を変えた再送は409だった。[元の実行記録](./20261203T154248Z-coordinator-rust-checkpoint-result-http.md)

## 変更Path

- `crates/awop-control-plane/src/runner_task_checkpoint_store.rs` の結合試験。

## 検証

- Control Plane `3dc0c73` を基点とする作業ツリーで、`checkpoint_store_db_preserves_exact_replay_and_rejects_conflicts` が1件成功。隔離PostgreSQLにMigration 80件を適用・照合した。`git diff --check` 成功。

## Findings

- キュー経由では最初の応答時にLeaseが保持され、処理ワーカーの実行後に保存と解放が成立した。

## Follow-up

- 署名済みRunnerから停止結果を配送し、再接続後の再開まで確認する。[Control Plane側の再開試験](../../06-task-assignment/AWOP-06-08/20261203T155053Z-coordinator-rust-checkpoint-resume-http.md)
