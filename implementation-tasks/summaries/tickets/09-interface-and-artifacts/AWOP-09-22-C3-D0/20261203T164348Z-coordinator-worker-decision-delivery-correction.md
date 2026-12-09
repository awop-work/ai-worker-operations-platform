# AWOP-09-22-C3-D0 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／Workerの判断待ちと通知
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T16:43:48Z

## 実行結果

[先の実行記録](./20261203T160638Z-coordinator-rust-worker-decision-delivery.md)を補足する。既存の試験境界で、Workerの判断待ち通知、停止と資源解放、通知と結果の配送、判断への回答を検証した。

## 変更Path

- なし。Runnerの変更は元の実行記録を参照。

## 検証

- `cargo test --locked --offline -j 2 -p awop-runner --lib` は277件成功、失敗0件、ignore指定3件。
- Control Planeの隔離PostgreSQLで80件のマイグレーションを適用・照合し、WAITING、停止結果、判断回答の再送を含むHTTP試験1件が成功。
- RunnerとControl Planeの `git diff --check` は成功。

## Findings

- Runnerの `crates/awop-runner/src/runtime/task_waiting_delivery.rs` と既存の実行境界で、元受領と停止の証拠を照合してから通知する。
- Control Planeの検証は `crates/awop-control-plane/src/runner_task_checkpoint_store.rs` の既存隔離DB試験を使った。
- 署名済みRunnerの通常起動からの実Worker通知は未確認。

## Follow-up

- 署名済みRunnerの通常起動で、Stagingの実Workerから判断待ち、回答、再開までを確認する。
