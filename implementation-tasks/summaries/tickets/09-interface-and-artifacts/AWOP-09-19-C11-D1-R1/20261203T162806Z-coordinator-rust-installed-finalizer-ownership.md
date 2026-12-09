# AWOP-09-19-C11-D1-R1 実行Summary

- Task: AWOP-09-19-C11-D1-R1
- Worker: Coordinator
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03 16:28:06 UTC

## 実行結果

通常起動のRunnerで、手動Finalizerと自動割当から既存Worktreeを開く経路を追加した。現在の登録とSession、Repository Bindingと利用同意を確認する。同じProject・Repository・Task・Executionについて成功した検証のJournalから、割当と同じ内容の識別子と基準コミットを取得する。派生ブランチ、Gitの登録情報、ファイルシステムの同一性が一致する既存Worktreeを既存Finalizerへ渡す。元の登録と照合し、利用同意やBindingが変わると停止する。

既存Worktreeの照合はAWOP-05-07-C1のWorker結果を受け入れた。同じ割当の再送は既存Journalを読み返す。作業内容の照合はFinalizerの既存Git検査を使う。

## 変更Path

- `crates/awop-runner/src/runtime.rs`
- `crates/awop-runner/src/runtime/installed_finalizer.rs`
- `crates/awop-runner/src/runtime/installed_finalizer/manual.rs`
- `crates/awop-runner/src/runtime/installed_finalizer/ownership.rs`
- `crates/awop-runner/src/repository/worktree.rs`

## 検証

- `cargo test --locked --offline -j 2 -p awop-runner --lib finalizer` 18件成功、失敗0件、skip 0件。一時Gitリポジトリで、通常起動と同じホスト非依存の経路から既存Worktreeを開き、検証済み内容の合成コミットを1件作成した。同じ割当の再送後もHEADは同じ。未作成、別の実行・内容・ブランチ・Sessionや登録およびBindingの変更を拒否した。
- Workerの `cargo test --locked --offline -j 2 -p awop-runner --lib worktree` 24件成功、失敗0件。登録同意、曖昧なBinding、既存capability、終了済みWorktreeの拒否、基準コミットの保持を確認した。
- Runnerの `git diff --check` は成功。

## Follow-up

- 署名済み通常RunnerとStagingで、手動開始と自動割当の両経路について結果受付までを確認する。既存のFinalizer割当を新Sessionへ引き継ぐ互換性検証も残る。
