# AWOP-06-08 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／Supervisor対応待ちの明示再開
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T23:31:08Z

## 実行結果

保存済みの `SUPERVISOR` を持つ待機情報を、旧版と同じように読み込めるようにした。競合確認前は新Sessionでも再開できず、確認後の明示再開でExecution、Lease、START命令が各1件作成された。Coordinatorは実差分とDB試験を確認し、Workerの初回報告を受け入れた。[Workerの実行記録](./20261203T224557Z-slot-1-attempt-01.md)

## 変更Path

- `crates/awop-control-plane/src/task_state_store.rs`（Workerの実装・局所試験、Coordinatorの整形）、`crates/awop-control-plane/src/runner_task_checkpoint_store.rs`（Coordinatorの結合試験）。

## 検証

- Control Plane `3dc0c73` を基点とする作業ツリーで、`cargo test --locked --offline -j 2 -p awop-control-plane --lib task_state_store` の対象2件、`checkpoint_store_db_preserves_exact_replay_and_rejects_conflicts` の隔離PostgreSQL試験1件に成功。Migration 80件を適用・照合し、隔離DBを削除した。整形確認と `git diff --check` は成功。

## Findings

- 旧Control Plane `26d9455` の `src/control-server/task-assignment/task-state-lifecycle.ts` は `SUPERVISOR` を既知の値として扱う。再開HTTPは旧Sessionと別の直前Executionを退け、同じ操作の再送では同じExecutionを返した。再開時の本人、現在Session、Lease、競合確認と、判断待ちへの回答権限の各条件を維持した。

## Follow-up

- 署名済みRunnerとStagingで再開を確認する。失効済みの受領命令に対する再送応答の差は別の検証として残る。
