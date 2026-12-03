# AWOP-06-08 実行Summary

- Task: AWOP-06-08
- Worker: Coordinator
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03 15:50:53 UTC

## 実行結果

Rust Control Planeの通常Checkpoint結果の結合テストを延長し、同じRunnerの再接続から明示再開までを公開HTTPハンドラーで確認した。再開時に旧Sessionの終了を照合する既存の条件を維持した。旧TS `26d9455` とRust `3dc0c73` は同じ一意制約で同一Runnerの `CONNECTED`／`OFFLINE` Sessionを1つに制限し、接続時は旧 `CONNECTED` Sessionの終了と新Sessionの登録を同じトランザクションで行う。通常接続で旧Sessionが未終了のまま、新Sessionから再開できなくなる事例は確認されなかった。

## 変更Path

- `crates/awop-control-plane/src/runner_task_checkpoint_store.rs` の既存ローカルDB統合テスト

## 検証

- ローカルPostgreSQLの隔離DBに80件のMigrationを適用・照合。Checkpoint保存と通常のSession再接続・Task再開を組み合わせた試験1件が成功した。検証後に隔離DBを削除した。
- 旧Sessionからの同一Session再開は拒否され、再接続後の旧Sessionは401。新Sessionから直前と異なるExecutionを指定すると拒否される。正しい指定では同じClaimに2回目のExecution・新Lease・START命令が作成され、旧Leaseは解放済み、Checkpointは検証済みで残る。同一再送は同じExecution IDで `DUPLICATE`、操作IDを流用して内容を変えると拒否された。
- 対象の `git diff --check` は成功。

## Follow-up

- RunnerがローカルのCheckpoint・Worktree・Journalを照合する経路は別のRunner試験で確認済み。署名済み通常Runnerからの実タスク停止・再接続・再開と、Blocker／Timeoutに対する自動復旧は未確認。
