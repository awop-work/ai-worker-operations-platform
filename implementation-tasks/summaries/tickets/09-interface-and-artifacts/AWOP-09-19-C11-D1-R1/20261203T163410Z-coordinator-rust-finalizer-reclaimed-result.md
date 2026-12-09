# AWOP-09-19-C11-D1-R1 実行Summary

- Task: AWOP-09-19-C11-D1-R1
- Worker: Coordinator
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03 16:34:10 UTC

## 実行結果

通常起動のRunnerで、Control Planeが新しいセッションに再発行したFinalizer割当と、同じ復元世代のJournalに残る未通知の確定結果を照合する。割当と保存済みの命令が一致し、現在の登録と利用同意が有効な場合に、保存済みの結果を新しいセッションで再送する。自動取得と手動開始の両方から使う。手動開始では現在担当している実行IDとも照合する。

再送時はGit操作を行わない。サーバーが同じ結果を受理したか重複と認識し、元のJournal行と割当が引き続き有効な場合にだけ通知済みを記録する。

## 変更Path

- `crates/awop-runner/src/runtime/installed_finalizer.rs`
- `crates/awop-runner/src/runtime/installed_finalizer/manual.rs`
- `crates/awop-runner/src/runtime/installed_finalizer/ownership.rs`

## 検証

- `cargo test --locked --offline -j 2 -p awop-runner --lib finalizer -- --quiet` は18件すべて成功。再取得した命令との照合、別実行、別ブランチ、別復元世代、ダイジェスト不一致、結果不明の拒否を確認した。
- Runnerの `git diff --check` は成功。

## Follow-up

- サーバー側の期限切れ割当と現セッションの認可はAWOP-09-19-C11-D2で検証する。
- 結果不明の旧操作はGitやDraft PRの状態を再照会する必要がある。旧セッションでサーバーへの結果保存だけが完了し、応答をRunnerが受け取れなかった場合も引き続き確認する。
- 署名済みRunnerの通常起動とStagingによる両経路の確認が残る。
- 旧Control Plane `26d9455` の `src/control-server/persistence/runner-finalizer-command-queue.ts` は確定結果の重複判定より前に旧割当のSessionを照合しており、結果保存後に別Sessionから届いた再送を拒否する。現行Rustも同じ境界を維持する。
