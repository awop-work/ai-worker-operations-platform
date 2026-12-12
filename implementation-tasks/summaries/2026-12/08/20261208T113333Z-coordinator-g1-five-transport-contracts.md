# G1のタスク通信5操作と配布候補の試験

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-08T11:33:33Z

## 実行結果

AWOP-05-11の試験専用経路について、旧新4構成の隔離HTTPS試験と、Runner 0.2.7およびControl Plane PR #183の必須CIを照合した。両側の現行CIで確認した範囲を、G1の契約ごとの証拠に加えた。

| 操作 | Rust Runner 0.2.7 | Rust Control Plane PR #183 |
| --- | --- | --- |
| 受領 | `claim_receipt_requires_local_readiness_and_preserves_checked_identity` は準備完了と受領対象の照合を検査する。 | `check_assignment_atomicity` は受領時の書き込みを検査する。同一キーの再送で同じ実行が返ることは先行の隔離HTTPS試験で確認した。 |
| 実行直前のLease照会 | `proof_matches_exact_command_payload_and_monotonic_deadline` は命令内容と期限を照合する。 | `check_lease_http` は正しい認証でLeaseの証拠を返し、旧セッションや不一致のダイジェストを拒否する。 |
| 結果返送と再送 | `task_result_requires_exact_durable_replay_and_current_session` は現在のセッションと保存済み結果に再送が一致することを検査する。 | `check_command_poll_continues_saved_result` は結果再送を受理し、結果保存が1件のままであることを確認する。 |
| 取消し | `transport_cancel_ingress` は取消しを受理し、古いセッション・復元世代からの入力を拒否する。 | `check_remote_cancel_claim` は合成した外部結果の受理後にTaskが取消し済みとなり、Leaseが解放されることを確認する。 |
| 再接続 | `recovery_evidence_requires_explicit_cancel_or_a_correlated_new_execution` は再開に必要な取消し・新Executionの証拠を検査する。 | `reconnect_validates_device_and_preserves_one_connected_session` は旧セッションの終了と現行接続が1件であることを確認する。 |

## 変更Path

- `docs/migrations/rust/compatibility-matrix.md`

## 検証

- Runner `5375901` のtree `0b07d9d` と対象の5関数を `git show`・`git grep` で確認した。配布元に対応するRustビルド・試験ステップは成功済み。 [Runner CI](https://github.com/awop-work/awop-runner/actions/runs/47966001739/job/147139874086)
- Control Planeのマージ `f9c1ecf` とCI入力のtree `ce546746` は同一。4操作は `browser_auth_http` の必須DB試験、再接続は `runner_session_http` が対象で、実DBステップは成功済み。 [Control Plane CI](https://github.com/awop-work/awop-control-plane/actions/runs/48018536231/job/147313529360)
- 既存の隔離HTTPS試験とCIの結果を使い、既に通った試験は再実行しなかった。 [混在検証](../../../../research/migrations/rust/compatibility-matrix.md#control-plane-と-runner-の混在検証)

## Findings

- 旧新の組合せを通した試験と、各配布候補の試験はそれぞれ上記の範囲を証明する。0.2.7と `f9c1ecf` を組み合わせた同一実行の記録はない。
- 並行レビューはRunner側の5操作を照合した。Control Planeの固定版を確認しきれない部分報告だったため、Coordinatorが現行の実DB試験と成功したジョブを補った。 [並行レビュー](20261208T111814Z-review-g1-awop-05-11-transport-scenarios-dec08-slot-1-attempt-01.md)

## Follow-up

- G1の最終受入には、Staging切替で待機データを保持した記録と、稼働版・配布元の照合が残る。
