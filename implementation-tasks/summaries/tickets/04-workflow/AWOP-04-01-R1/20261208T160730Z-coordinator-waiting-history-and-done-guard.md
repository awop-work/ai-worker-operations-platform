# WAITINGへの遷移と検証未達時の状態を確認

- Task: AWOP-04-01-R1
- Worker: coordinator
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v26`
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-08T16:07:30Z

## 実行結果

Runnerの通知によるWAITING遷移と、Verifier未達時に実装タスクをDONEにしない処理を、既存のRust実DB試験に追加した。

## 変更Path

- `crates/awop-control-plane/src/runner_task_checkpoint_store.rs`
- `crates/awop-control-plane/src/map_incremental_application_write.rs`

## 検証

- `checkpoint_store_db_preserves_exact_replay_and_rejects_conflicts` で、正規通知の待機情報4項目、Task版、同じExecutionのWAITING、状態履歴1件、工程履歴不変を確認した。情報不足や通知と操作の不一致ではTaskと両履歴を維持した。新Executionでの再開と旧Executionの拒否も同じ既存試験で通過した。
- `map_incremental_task_completion_and_rejection_are_transactional` で、Verifierが未達の場合はMapの反映後もTaskがREVIEWに留まり、状態・工程履歴が増えないことを確認した。両試験とも隔離PostgreSQLで各1件成功、失敗・スキップ0件。
- WAITINGと待機情報の整合を強制するDB移行SQLは旧版と同じGit blob `f1e02ac1`。Exploreの受理は、既存の検証で監督の応答・調査証拠の条件を満たす場合だけDONEへ進んだ。 [Exploreの検証](../AWOP-04-04-D1/20261208T081218Z-coordinator-explore-supervisor-parity.md)

## Findings

- 旧試験との照合では待機遷移の履歴の不足が指摘された。Jevの判断は再評価後も確信度が基準未満で、Coordinatorが対象コードと試験結果を照合した。 [照合報告](../../../2026-12/08/20261208T155550Z-review-g2-lifecycle-two-legacy-cases-v24-slot-1-attempt-01.md)

## Follow-up

- 旧 `awop-04-01-R1-task-lifecycle-mutation.test.ts` は条件付き撤去候補。G1受入と統合版の必須Rust DB CI成功後に撤去する。
