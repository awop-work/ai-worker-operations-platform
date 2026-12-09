# AWOP-09-19-C11-D1-R1 実行Summary

- Worker: `coordinator`
- Attempt: G2の通常起動におけるFinalizer復旧照合
- Outcome: `partial`
- Execution Repository: `runner`
- Updated At: 2026-12-07T04:39:06Z

## 実行結果

旧TypeScript `84ab9b8` の通常起動は、Finalizerの取得・結果送信に使うHTTPクライアントと、保存済み結果の再送の両方を構成する。署名済み0.2.4と同じソースを持つRust `f2165f7` の通常起動は、復旧待ちではTaskHost不在を確認して戻るため、停止済みの旧割当を照合する処理に到達しない。

別の修正候補では、通常起動のRunnerが停止確認済みCheckpointを持つ場合に、既存の読み取り照合を呼べるようにした。新規受領の保留と、TaskHost不在時の取消し後Worktree整理の拒否を維持した。

## 変更Path

- `crates/awop-runner/src/runtime.rs`。0.2.4とは別のローカル作業コピーに変更した。

## 検証

- 旧版の `src/runtime/remote-cancel-production-host.ts` 1472–1492、1559–1615、1994–2023、2111–2133と、`src/runtime/finalizer-production-loop.ts` 137–157を確認した。
- Rustの `crates/awop-runner/src/main.rs` 638–655、`runtime.rs` 305–368、707–744、1436–1484、`runtime/installed_vm_task.rs` 358–367を確認した。
- `runtime/recovery_session.rs` 218–313の照合処理は、登録・紐付け、旧割当、停止済みWorktree、現在のセッションを確認し、読み取りで確定した証拠を送信する。Control Plane側の実DB試験は [PR #179](https://github.com/awop-work/awop-control-plane/pull/179) で4件実行済み。
- ローカル修正版でCheckpointと受領証の既存試験6件、Git PushとPR作成の拒否試験1件、Rustのフォーマットおよび差分検査が成功した。
- TaskHostなしの通常起動と同じ受領判定を、同一の合成Checkpointと認証付きのローカルHTTPSで比較した。修正前は照合要求が届かず失敗した。修正後は紐付けを解決し、`REVIEW` の場合にFinalizerの `READ` を送り、`NOT_AVAILABLE` を受け取った。
- 続く `CANCELED` の確認後も、CheckpointとJournalの内容およびWorktreeを保持した。観測した通信は紐付けと状態の取得各2回、Finalizerの `READ` 1回。新規受領、`CONFIRM`、結果送信、Git操作は発生しなかった。
- 完了済みPushのケースでは、同じ受領判定を使い、隔離Worktreeの現在のCommitとローカルGitサーバーが提示するリモート参照を実際のGitクライアントで照合した。最初の `CONFIRM` の応答を失っても、次の照合で同一内容を送信した。`DUPLICATE` を受理して証拠IDを保存し、3回目は保存済みの証拠IDを使って再送を止めた。サーバーが観測したGit操作は参照の読取だけで、Checkpoint、Journal、Worktreeを保持した。認証付きHTTPSの応答は合成。実DBの証拠保存は別の既存試験で確認済み。
- 隔離試験用の差分を取り除いた後、修正版を再ビルドした。 `cargo test --offline --locked -p awop-runner --lib finalizer` は29件成功、失敗0件。フォーマット、差分検査も成功した。

## Findings

- 独立レビューは、固定コミットの読み出しが自動承認で拒否されたためpartial。補助判定でfinding-2は低確信の `REQUIRED_FIX`。他は `UNRESOLVED`。Coordinatorは配布元と同じソースの起動分岐を確認し、試験で再現した読み取り照合の欠落を修正対象と判断した。

## Follow-up

- 修正はローカルの作業コピーにある。署名済みRunnerとStagingでの再接続・確定通知の確認が残る。
