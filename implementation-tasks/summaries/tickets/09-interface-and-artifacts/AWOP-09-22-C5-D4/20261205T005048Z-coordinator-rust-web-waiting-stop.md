# AWOP-09-22-C5-D4 実行Summary

- Worker `coordinator`
- Attempt 手動記録
- Outcome `completed`
- Execution Repository `control-plane`
- Updated At 2026-12-05T00:50:48Z

## 実行結果

Webで受領したタスクの安全停止結果を、START命令に保存した受領時のタスク版で照合する。判断待ちに移った後の現在版を使った場合は拒否し、停止結果もLeaseの変更も残さない。同じ正しい結果を並行送信すると双方に204を返し、停止結果と安全処理を各1件だけ記録する。安全処理がLeaseを一度解放する。[正式Ticket](../../../../09-interface-and-artifacts/tickets/AWOP-09-22-C5-D4-control-start-waiting-ingress.md)

## 変更Path

- `crates/awop-control-plane/src/runner_task_stop_results.rs`
- `crates/awop-control-plane/src/runner_result_safety.rs`

## 検証

- 隔離PostgreSQLで80件のマイグレーションを適用・照合した。`cargo test --locked --offline -j 2 -p awop-control-plane --test browser_auth_http -- --ignored --test-threads=1` は1件成功。
- 上記の試験DBのクローンで、`cargo test --locked --offline -j 2 -p awop-control-plane --lib queued_safe_stop_survives_restarts_and_releases_the_lease_once -- --ignored --test-threads=1` は1件成功。既存のCLI受領・安全停止・取消しの試験も同じ実行に含む。両コマンドとも失敗・skip 0件。
- Rustの整形確認と `git diff --check` は成功。今回作成した試験DBだけを削除した。

## Findings

- Web受領命令の操作IDは発行時のタスク版を使って生成する。待機状態に移るとタスク版が進むため、現在版から元命令を再構成できない。[安全停止とLease解放の要件](../../../../../requirements/07-conflict-and-gates.md)

## Follow-up

- 配布版での結果保存と、キューの最後の空き枠を争う条件は未確認。
