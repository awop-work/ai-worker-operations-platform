# AWOP-06-09-R4 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v5`
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T09:45:53Z

## 実行結果

Control Plane `f9c1ecf` のRust Safety Workerを、既存のRunner試験データを複製した専用PostgreSQLで検証した。失効イベント登録後にLeaseを更新すると、古いイベントは処理済みになり、Task・Execution・Leaseは更新後の状態を維持した。現在のLeaseが期限切れになると、TaskとExecutionがWAITINGに移り、Lease・Claim・Reservationが保持された。同じ期限切れを再処理してもイベントは増えなかった。

認証済みRunnerのSTOP結果では、停止証明の欠落と `STOP_REQUESTED` を有効・期限切れの両Leaseで拒否し、Result・Command Outbox・Task Queue・Leaseの全行が変わらないことを確認した。正しい停止証明を受理した後でLeaseを更新すると、古い結果を処理しても更新済みLeaseは解放されなかった。期限切れLeaseに対する現行の停止証明では、結果を保存した時点でLeaseを保持し、Worker処理後にのみ解放した。Task Assignee・Claim・Reservationは保持された。

## 変更Path

- `crates/awop-control-plane/src/lease_expiry_worker.rs`
- `crates/awop-control-plane/src/runner_safety_lease_test.rs`
- `.github/workflows/ci.yml`

## 検証

- `awop-db apply-local` で隔離DBのMigrationを適用し、既存の `finalizer_ci.sql` を使用した。最終候補の `safety_lease_transitions_preserve_renewals_and_require_stop_proof` は指定実行1件成功・失敗0・スキップ0。既存の別のDB試験は再実行していない。
- `cargo fmt --all -- --check`、`cargo clippy --locked --offline --lib --tests -- -D warnings`、CIのYAMLおよびシェル構文、基準ツリーへのパッチ適用検査は成功。

## Findings

- 今回の変更はRustのテストと既存必須CIへの接続。候補パッチのSHA-256は `bb4f7b8ec47292e9fef88ffa5de793424be3ace1af24025a8d937bc3d9d4f5e6`。
- Lease更新は、旧比較試験と同様に試験DBで確定済みの更新を用意し、その前後のWorker処理を確認した。Runnerからの更新要求自体は今回の試験範囲外。

## Follow-up

- 通常Result、Git操作監査、内部Safety行とRunner取得の分離、Cancelの一連の処理、満杯時の受付をRust側で確認する。旧Safetyゲートは必要な確認と最終CIが揃うまで維持する。[残るSafety経路の照合](../../../2026-12/08/20261208T094039Z-review-g2-safety-ingress-coverage-f9c1ecf-slot-2-attempt-01.md)
