# AWOP-06-08 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／Checkpoint保存後の再接続と明示再開の訂正
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T22:40:49Z

## 実行結果

Checkpoint保存後、同じRunnerの再接続と新Sessionからの明示再開を公開HTTPハンドラーで確認した。旧Sessionと異なる直前Executionを拒否し、正しい要求では同じClaimに新Execution、Lease、START命令を作った。同じ操作の再送は `DUPLICATE` となった。[元の実行記録](./20261203T155053Z-coordinator-rust-checkpoint-resume-http.md)

## 変更Path

- `crates/awop-control-plane/src/runner_task_checkpoint_store.rs` の結合試験。

## 検証

- Control Plane `3dc0c73` を基点とする作業ツリーで、`checkpoint_store_db_preserves_exact_replay_and_rejects_conflicts` が1件成功。隔離PostgreSQLのMigration 80件を適用・照合し、試験後に隔離DBを削除した。`git diff --check` 成功。

## Findings

- 旧TS `26d9455` とRust `3dc0c73` は同じ一意制約でRunnerの有効Sessionを1つに制限する。試験では旧Leaseが解放済みで、検証済みCheckpointが残り、同じ操作IDで内容を変えた要求を拒否した。

## Follow-up

- 署名済みRunnerから実タスクの停止、再接続、再開を確認する。BlockerやTimeoutの自動復旧は未確認。
