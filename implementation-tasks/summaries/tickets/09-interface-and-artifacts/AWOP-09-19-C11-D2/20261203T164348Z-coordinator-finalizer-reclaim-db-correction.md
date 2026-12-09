# AWOP-09-19-C11-D2 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／Worker attempt-01の検証
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T16:43:48Z

## 実行結果

[先の検証記録](./20261203T163743Z-coordinator-rust-finalizer-reclaim-db.md)の書式を訂正する。この手動検証は完了した。Coordinatorは、期限切れのFinalizer割当を同じRunnerの現セッションへ引き継ぐ[Workerのattempt-01](./20261203T163743Z-slot-1-attempt-01.md)を受け入れた。

## 変更Path

- なし。実装修正はWorkerの記録を参照。

## 検証

- `cargo test --locked --offline -j 2 -p awop-control-plane --lib finalizer_reclaims_expired_claim_and_keeps_unknown_remote_outcome -- --ignored` は隔離PostgreSQLで1件成功。初回はテストデータが既存の状態制約に反したため、初期状態を補正して再実行した。
- `awop-db apply-local prisma/migrations` と `awop-db check-local prisma/migrations` は80件すべて成功。
- `git diff --check` はWorkerの2ファイルで成功。

## Findings

- `crates/awop-control-plane/src/runner_finalizer_queue.rs` は、同じRunner、現セッションに結び付く実行、復元世代、権限、Snapshotを照合する。
- `crates/awop-control-plane/src/runner_finalizer_queue_test.rs` のHTTP試験で期限前とSnapshot失効時の拒否、現セッションでの再取得と結果保存、旧セッションの拒否と同一結果の重複応答を確認した。

## Follow-up

- 署名済みRunnerとStagingでの結果配送は別途確認する。
