# AWOP-04-13-C3 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／Checkpoint受領証の保存と再送の訂正
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T22:40:49Z

## 実行結果

受領証の復元世代をProtocolが定める10進文字列で照合した。同じID・内容の再送は既存の記録を返し、同じIDで異なる内容、片側の行の欠落、ダイジェストの不一致は保存時の競合として扱う。[復元世代の記録](./20261203T145515Z-coordinator-rust-checkpoint-receipt-generation.md) [再送と競合の記録](./20261203T153852Z-coordinator-rust-checkpoint-receipt-conflict.md)

## 変更Path

- `crates/awop-control-plane/src/runner_task_checkpoint_store.rs`。

## 検証

- Control Plane `3dc0c73` を基点とする作業ツリーで、`cargo test --locked --offline -j 2 -p awop-control-plane --lib checkpoint_store` の対象2件と、隔離PostgreSQLの保存試験1件が成功。Migration 80件を適用・照合した。`git diff --check` 成功。

## Findings

- 実DBで旧型の証跡との照合、存在しない元命令の拒否、ロールバックを確認した。正規の結果APIからの同期処理と永続キューは後続の局所試験でも確認済み。[公開結果APIの記録](../AWOP-04-13-C1/20261203T154248Z-coordinator-rust-checkpoint-result-http.md)

## Follow-up

- 署名済みRunnerからStagingのControl Planeに届いた受領証を確認する。
