# AWOP-05-09-C2 旧Worktreeを使った再開

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `runner`
- Updated At: 2026-12-04T16:54:20Z

## 実行結果

旧TypeScript版の停止受領証を、同じ実行のJournal、承認された契約、保存済みCheckpointと照合する。停止前に `STARTED` だった元命令が、安全停止後に `UNKNOWN` になった場合も、対応する受領証があれば再開用の履歴照合を通す。永続Journalの `UNKNOWN` は保持する。

Gitの実indexは読み取り専用で開き、私有コピーと隔離設定でWorktreeを観測する。保存済みの状態に一致し、Runnerに対して新しいExecutionが返った場合、既存のWorktreeを取得済みとして記録する。操作IDを維持した再試行で、同じチェックアウトを再取得する。

## 変更Path

- `crates/awop-runner/src/recovery/local.rs`
- `crates/awop-runner/src/runtime/lease_checkpoint.rs`
- `crates/awop-runner/src/runtime/lease_checkpoint/normal.rs`
- `crates/awop-runner/src/runtime/recovery_session.rs`
- `crates/awop-runner/src/runtime/task_cli.rs`
- `crates/awop-runner/src/transport/task_result.rs`
- `crates/awop-runner/src/repository/git.rs`
- `crates/awop-runner/src/repository/worktree.rs`
- `crates/awop-runner/src/repository/system_worktree.rs`

## 検証

- `cargo test --locked --offline -p awop-runner --lib -- lease_checkpoint repository:: cli_task_claim_composes_receive_resume_replay_and_rejection` の関連17件が成功。Worktreeを作成途中で誤取得する経路と、別Runnerの受領証・保存後の差分を拒否するケースを含む。
- CLIの再開経路を通すfixtureを加えた後、`cargo test --locked --offline -p awop-runner --lib -- lease_checkpoint cli_task_claim_composes_receive_resume_replay_and_rejection` の3件が成功。前回のExecutionを返す応答では再開を拒否してCheckpointを保持し、同一操作IDに対する新Executionの応答では旧Worktreeを再取得した。自然終了・実行中の停止の両ケースで、ステージ済みindexのバイト列と未ステージの作業ファイルが一致した。
- `git diff --check` が成功。

## Findings

- 旧 `runner@84ab9b8` の `src/runtime/task-checkpoint-host.ts` と旧TypeScriptの実出力から、自然終了の `SUCCEEDED` と、実行中の停止の `UNKNOWN`／`SAFE_STOP` を確認済み。[前回の実出力の観測](./20261204T164112Z-coordinator-legacy-checkpoint-observation.md)
- 旧Control Planeの `src/control-server/workflow/task-workflow-production-input.ts` は `taskPlan` と `execution` を同じ承認済み契約に結ぶ。承認フラグを省略した旧AI CLIのJournalも、この明示的な承認情報で照合する。
- [並行レビュー](../../../2026-12/04/20261204T164342Z-review-legacy-ai-workflow-recovery-slot-1-attempt-01.md)ではJevが各指摘を `UNRESOLVED` と評価した。旧発行と履歴の根拠は確認済みで、Jevへの入力には旧Worktreeから実際に再開した結果がなかった。その後、隔離Gitでの観測とCLIの再開・再試行をローカルで検証した。レビュー報告自体は部分報告として回収した。

## Follow-up

- Gitlinkを含む古いWorktreeの再取得と、署名済みRunnerから実Stagingへの再開は未検証。隔離観測ではGitlinkと安全な観測を確認できない設定を拒否する。
