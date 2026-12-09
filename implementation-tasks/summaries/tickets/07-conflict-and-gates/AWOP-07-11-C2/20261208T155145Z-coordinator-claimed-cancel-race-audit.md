# Claim済みTaskの同時取消しと監査を検証

- Task: AWOP-07-11-C2
- Worker: coordinator
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v24`
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-08T15:51:45Z

## 実行結果

同じClaim済みTaskに対する2件の取消しを、ProjectのDBロックで重ねた。取消しは1件だけ成立し、Taskの版、Execution、Claim、Lease、命令、状態履歴、監査を確認した。

## 変更Path

- `crates/awop-control-plane/src/cancel_repository_test.rs`

## 検証

- `cancellation_admission_is_atomic_and_preserves_pending_safety` は専用PostgreSQLで成功1件、失敗・スキップ0件。監査のProject、操作者、対象、Execution、理由、日時、復元世代を確認した。監査保存の障害で他の変更が残らないことも、既存の検査が確認した。
- Rustのフォーマット、テストビルド、Clippy、パッチ適用検査が成功。

## Findings

- Workerは変更と書式を確認した部分報告。Coordinatorが同時要求の拒否条件を明示し、統合候補に加えて実DBで検証した。 [Worker報告](./20261208T154649Z-slot-1-attempt-01.md)

## Follow-up

- C2の旧DB試験は条件付き撤去候補。C0の旧試験は、取消し後の旧Executionに対する各入口の拒否を確認するまで維持する。
