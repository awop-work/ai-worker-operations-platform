# AWOP-05-10-R35 可用性と受領・Heartbeatの競合試験

- Worker: `coordinator`
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v11`
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T10:35:38Z

## 実行結果

認証済みHTTPでPAUSEとTask受領の順序を確認した。PAUSEが先の場合は受領を拒否し、Claim、Lease、Reservation、Execution、Outboxがすべて0件だった。Task受領がRunnerをロックした後にPAUSEが届くと、受領の確定を待ってPAUSEが成功した。実行は `STARTING` のまま残り、5種の行は各1件だった。

RECONCILEがRunnerをロックした後にHeartbeatを送り、両処理の実DB上の待機を確認した。RECONCILEのコミット後にPostgreSQLが直列化エラー `40001` を返し、Heartbeatは再試行で204となり、Sessionの時刻とバージョンを1回だけ更新した。

## 変更Path

- `crates/awop-control-plane/src/runner_task_receipt.rs` の試験モジュール
- `.github/workflows/ci.yml`

## 検証

- `receipt_and_manual_pause_preserve_the_order_of_the_committed_operations` と `heartbeat_retries_after_an_overlapping_availability_reconcile` は同じ専用PostgreSQLで各1件成功、失敗・スキップ0件。
- Heartbeat試験ではPostgreSQLの `40001` を2件観測した。HTTP経路で発生した1件と、同じ認証queryを古いSnapshotで実行して直接確認した1件だった。
- Rustフォーマット、Clippy、CIのYAMLとシェル構文、基準ツリーへのパッチ適用検査が成功。

## Findings

- 旧 `control-plane@26d9455` の `runner-availability.test.ts:508-540,575-607` に対応する。RustではHeartbeatの認証がRunnerをロックするため、新しい試験ではRECONCILEが先にRunnerをロックする順序で実競合を発生させた。 [読み取りの照合](../../../2026-12/08/20261208T103202Z-review-g2-heartbeat-reconcile-race-f9c1ecf-slot-2-attempt-01.md)

## Follow-up

- 候補PRの必須CIで新規2試験の実行を確認する。可用性の既存ゲートには権限失効などの照合が残る。
