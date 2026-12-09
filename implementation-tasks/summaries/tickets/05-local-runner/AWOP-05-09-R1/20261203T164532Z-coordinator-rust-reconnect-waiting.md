# AWOP-05-09-R1 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／再開CLIの待機理由
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T16:45:32Z

## 実行結果

通常起動の `task resume` に、認証済みセッションで復旧を保留した理由と確認手順を返すようにした。復旧が保留された間は受領不可とし、再開要求を送らない。

## 変更Path

- `crates/awop-runner/src/recovery/reconnect.rs`
- `crates/awop-runner/src/runtime/task_cli.rs`

## 検証

- `cargo test --locked --offline -j 2 -p awop-runner --lib waiting_reasons_keep_distinct_checkpoint_and_git_recovery_guidance` は1件成功。破損チェックポイントとGit状態不明の理由コードと手順を確認した。
- `cargo test --locked --offline -j 2 -p awop-runner --lib cli_task_claim_composes_receive_resume_replay_and_rejection` は1件成功。壊れたチェックポイントで待機を返し、再開要求の送信件数と既存のローカル受領記録が変わらないことを確認した。
- `git diff --check` は成功。

## Findings

- 旧Runner `84ab9b8` の `src/recovery/reconnect-reconcile-evidence.ts` と `src/recovery/reconnect-reconcile-contract.ts` は待機理由、手順と受領不可を返す。RustのCLIは、ローカルで確認できた理由を既存の理由コードで返す。
- 旧Runnerの `src/recovery/reconnect-reconcile.ts` は、結果不明のGit操作を観測用の依存に渡す。現行Rustの `crates/awop-runner/src/recovery/local.rs` は未確認の外部操作を検出し、観測せずに保留する。

## Follow-up

- Gitの結果が不明な旧操作について、既存の観測・結果記録に至る試験と実行境界を移植する。署名済みRunnerとStagingの確認も残る。
