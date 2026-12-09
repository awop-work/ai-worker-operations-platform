# AWOP-09-19-C11-D1-R1 実行Summary

- Worker: Coordinator
- Attempt: Finalizer単独停止の手動検証
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T22:36:05Z

## 実行結果

Finalizerだけが切断した場合に、元の変更操作のプロセスグループを回収し、子孫が残っていないことも確認できれば、停止済みの復旧記録を作る経路を追加した。既存の作業ディレクトリ、元のTask Contract、旧ExecutionのJournal、同じ復元世代を照合する。未完了のタスク処理が残る場合、複数の未確定操作がある場合、既存Checkpointがある場合は記録を作らない。元のGit・Journal操作は保持する。

## 変更Path

- `crates/awop-runner/src/runtime/installed_finalizer.rs`
- `crates/awop-runner/src/runtime/installed_finalizer/claimed.rs`
- `crates/awop-runner/src/runtime/installed_finalizer/ownership.rs` の既存試験
- `crates/awop-runner/src/runtime/lease_checkpoint.rs`
- `crates/awop-runner/src/cli_adapters/process_io.rs`
- `crates/awop-runner/src/process/supervisor.rs`

## 検証

- `cargo test --offline --locked --lib finalizer_only_stop_saves_recoverable_checkpoint_without_mutating_journal` 1件成功。別のExecutionと未完了タスクを拒否し、停止記録から次のセッションで候補を得られること、旧Journalの該当行に変更がないことを確認した。ローカルの合成Worktreeを使用。
- `git diff --check` 成功。既存の未使用警告3件と、試験プロセスが一時ディレクトリを選び直す警告あり。

## Findings

- 停止の記録は、実際に変更操作を起動した最初の割当で、観測済みの子なし正常終了または検証済みの安全停止からだけ作る。子生成を検出して子孫の状態を証明できない場合は引き続き保留する。
- 署名済みRunnerとStaging、保存済みの照合証拠を用いる後続段階の再開は未確認。

## Follow-up

- Control Planeの明示再開と確認済み段階の引き継ぎを接続し、配布前に未解決操作を安全に処理できることを確認する。
