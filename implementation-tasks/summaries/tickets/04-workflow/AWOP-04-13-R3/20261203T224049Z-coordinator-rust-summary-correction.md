# AWOP-04-13-R3 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／通常Checkpointの保存と配送の訂正
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T22:40:49Z

## 実行結果

通常ClaimのCheckpointで元命令、承認済み契約、Git、保護Journalを照合する。検証済みの `workflow` と `resultWorkflow` を保存し、旧形式のCheckpointも読み込む。自然終了と資源解放を確認した場合は受領証を作る。実行中に保存した場合は、同じ実行の停止、資源解放、元命令の永続結果を確認してから受領証を作る。

## 変更Path

- `crates/awop-runner/src/runtime/lease_checkpoint.rs`、`crates/awop-runner/src/runtime/lease_checkpoint/normal.rs`、`crates/awop-runner/src/runtime/commands.rs`、`crates/awop-runner/src/runtime/installed_vm_task.rs`、`crates/awop-runner/src/runtime/result.rs`、`crates/awop-runner/src/recovery/local.rs`、`crates/awop-runner/src/transport/message.rs`。実行中の停止は既存の試験境界で確認した。

## 検証

- Runner `1699715` を基点とする作業ツリーで、`cargo test --locked --offline -j 2 -p awop-runner --lib checkpoint` の対象6件が成功。ライブラリ全体は273件成功、失敗0、ignore指定3件。`git diff --check` 成功。実ゲストは起動していない。

## Findings

- 応答503後に元命令が通知済みへ進んでも、受領証と本文は同じ内容で再送され、204後に通知済みとなった。停止結果がない間は受領証の生成を拒否した。[Workflow履歴](./20261203T142600Z-coordinator-rust-checkpoint-workflow.md) [自然終了](./20261203T145825Z-coordinator-rust-natural-checkpoint.md) [再送](./20261203T151709Z-coordinator-rust-checkpoint-retry.md) [実行中の保存](./20261203T152824Z-coordinator-rust-active-checkpoint.md)

## Follow-up

- 署名済みRunnerを使い、実行中のタスク停止からControl Planeでの保存と再開まで確認する。
