# AWOP-09-19-C11-D2 実行Summary

- Worker: Coordinator
- Attempt: b34f20a2-8ae6-47fd-a19a-982bd1c27bdc の受入検証
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-05T17:42:48Z

## 実行結果

正規の結果配送で `SAFE_STOPPED / REMOTE_STATE_UNKNOWN` と記録したPUSHを、再接続後に現在のセッションで照合できることを確認した。証拠保存後も旧割当の状態と結果は変わらず、同じ観測を再送すると同じ証拠IDを返す。

## 変更Path

- `crates/awop-control-plane/src/runner_finalizer_queue.rs`
- `crates/awop-control-plane/src/runner_finalizer_queue_test.rs`

## 検証

- 既存のローカルPostgreSQLに隔離した試験用DBで、80マイグレーションを適用し、`finalizer_recovery_observes_reported_unknown` を1件実行して成功した。試験用DBとロールは削除した。
- 異なる停止理由、保存済み結果IDやダイジェストの不一致、すでに成功と配送済みの結果を拒否した。通常のResult配送を経由して旧結果を作成し、照合前後の旧割当行が一致することを確認した。
- `git diff --check` 成功。

## Findings

- 今回の受入はControl Planeの照合候補と証拠保存まで。Runnerからの提出、証拠を用いる再開、配布前の排出は未確認。

## Follow-up

- Runnerの再接続時に認可済みの読み取りを接続し、完了が確認できた操作から次の段階へ引き継ぐ際に旧操作を再発行しないことを検証する。
