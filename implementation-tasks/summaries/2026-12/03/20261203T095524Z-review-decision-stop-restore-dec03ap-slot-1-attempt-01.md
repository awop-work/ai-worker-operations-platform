# review-decision-stop-restore-dec03ap 実行Summary

- Task: review-decision-stop-restore-dec03ap
- Worker: slot-1
- Attempt: 8b8ecf88-e167-4203-bc48-4ac2f53d7124
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T09:55:24.691Z

## 実行結果

固定版の旧 26d9455 と Rust 81a55d6、および指定された移行証跡を読み取り専用で照合した。3件とも既存実測は対象機能の一部に限られ、旧テスト全体の同一入力再現を示すものではない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455^{commit}; git rev-parse --verify 81a55d6^{commit}: 両固定コミットを確認。ファイル変更やテスト実行は行っていない。

## Findings

- 報告（未検証）: conflict-decision-application.ts：旧通常呼出元は src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:400 の再照合。Rustの対応入口は crates/awop-control-plane/src/runner_task_receipt.rs:23 からの receipt_conflict_snapshot.rs:316。既存実測では、変更なしの競合入力を旧読取りとRust SQLで取得し、入力項目・参照と識別ハッシュが一致した。ただし、これは入力読取りの比較であり判断適用全体の一致ではない。追加条件は、旧 tests/integration/awop-09-22-c5-d1/task-decision-answer.test.ts:1176 の停止後の明示再開を同一DB状態で通し、競合判断と保存状態を照合すること。根拠：docs/migrations/rust/2026-11-30-parity/conflict-current-input-and-revisions.tsv:2、source-behavior-index.tsv:243。
- 報告（未検証）: task-decision-answer/repository.ts：旧通常呼出元は src/control-server/runner-transport/task-transport.ts:3171 の判断通知保存、および task-assignment/claim-reservation/claim-reservation-waiting-resume.ts:402 の回答済み読取り。Rust対応入口は crates/awop-control-plane/src/runner_task_events.rs:232 と runner_task_decision.rs:190。既存の同一条件比較では、実行中の同じExecutionへの回答再送は旧が DUPLICATE と実行ID、Rustが REJECTED / EXECUTION_STALE を返す差が記録されている。追加条件は、旧テスト1176行の通知保存から回答・明示再開まで、応答と回答行を同一入力で照合すること。根拠：docs/migrations/rust/2026-11-30-parity/findings.md:32、case-oracles.tsv:642。
- 報告（未検証）: execution-management-read.ts：旧通常呼出元は src/control-server/task-assignment/claim-reservation/claim-reservation-waiting-resume.ts:517,613 の再開条件確認と復元後の再バインド前確認。Rust対応入口は crates/awop-control-plane/src/runner_task_receipt.rs:32 と receipt_waiting_admission.rs:36。既存実測では IN_PROGRESS/STARTING の復元が旧・Rustとも成功し、Execution は INVALIDATED、Lease は RELEASED、Task は WAITING となった。これは復元の比較であり、STARTING安全停止から回答後再開までの比較ではない。追加条件は、旧テスト1176行の started=false 拒否、started=true の安全停止とLease解放、未回答拒否、回答後の新Execution受理を同一入力で照合すること。根拠：docs/migrations/rust/2026-11-30-parity/restore-state-handover.tsv:16、case-oracles.tsv:642。

## Follow-up

- なし
