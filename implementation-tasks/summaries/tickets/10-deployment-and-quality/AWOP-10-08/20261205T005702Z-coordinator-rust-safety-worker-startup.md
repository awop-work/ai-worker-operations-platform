# AWOP-10-08 実行Summary

- Worker `coordinator`
- Attempt 手動記録
- Outcome `completed`
- Execution Repository `control-plane`
- Updated At 2026-12-05T00:57:02Z

## 実行結果

取消し、Runner結果、Lease失効を扱う常駐処理は、起動直後に保存済みの仕事を確認し、2回目以降を設定された間隔で実行する。定期間隔60秒の設定で、取消しのSTOP登録、停止結果による一度だけのLease解放、期限切れ実行の `WAITING` への移行を各5秒以内に確認した。[正式Ticket](../../../../10-deployment-and-quality/tickets/AWOP-10-08-capacity-test.md)

## 変更Path

- `crates/awop-control-plane/src/cancel_safety_outbox.rs`
- `crates/awop-control-plane/src/runner_result_safety.rs`
- `crates/awop-control-plane/src/lease_expiry_worker.rs`

## 検証

- `cargo test --locked --offline -j 2 -p awop-control-plane --test browser_auth_http -- --ignored --test-threads=1` は1件成功。
- `cargo test --locked --offline -j 2 -p awop-control-plane --lib queued_safe_stop_survives_restarts_and_releases_the_lease_once -- --ignored --test-threads=1` は1件成功。初回は固定のタスク版を再利用する試験データでLease失効の確認に失敗し、既存履歴より新しい版を使うよう修正した。再実行は失敗・skip 0件。
- 同じRustビルドで、受付停止ファイルの再起動後の継承と、排出中の新規実行拒否および安全処理の許可を確認する単体試験2件が成功した。
- PostgreSQLのマイグレーション80件を適用・照合した。作成した試験DBの後片付け、Rustの整形確認、`git diff --check` が成功した。

## Findings

- 旧Control Plane `26d9455` の `src/auth/server-runtime-owner.ts` は、取消し・結果・Lease失効の初回処理をタイマー登録前に開始する。現行Rustも、処理件数、並行数、再試行間隔を保ったまま同じ順序に揃えた。
- 新規受付停止時に、現行世代の既存実行について保存済み結果から処理を継続することは、移植計画C9の保守時の排出条件に沿う。

## Follow-up

- 配布版での起動と、VPS上での待ち時間は未検証。
