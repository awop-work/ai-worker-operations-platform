# AWOP-09-19-C11-D1-R1 実行Summary

- Worker: Coordinator
- Attempt: 応答が途切れた場合のRunner再開試験
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-06T18:56:34Z

## 実行結果

Runner `6c62899` の既存のCheckpoint試験で、再開要求が届いたあとにネットワーク応答が失われるケースを再現した。旧Pushの照合証拠を持つFinalizerと通常の旧Checkpointを、実際のRunner CLI処理と合成HTTP応答に通した。応答喪失後はCheckpointが変わらず、異なるExecutionを示した応答を拒否した。同じセッションの再試行では操作IDを省略しても送信済みのIDを再利用し、正しいExecutionが返ったときだけCheckpointを退避した。Finalizerの旧Journalはバイト単位で一致した。

退避が済んだ後にCLIを呼び直すと、Runnerは既に受理されたExecutionを対象にした要求を送った。試験のControl Planeはその要求を拒否し、Runnerは保存済みの再開結果を保持した。未確認の通常操作がJournalに残るケースでは、Runnerが要求を送らず停止した。

## 変更Path

- `crates/awop-runner/src/runtime/task_cli.rs`
- `crates/awop-runner/src/runtime/lease_checkpoint.rs`

## 検証

- `cargo test --offline -p awop-runner --lib runtime::lease_checkpoint::tests` が macOS 上で2件成功、失敗・Skipなし。合成のGitリポジトリとHTTP応答を使用した。外部Gitに対するPushやPR作成なし。
- 受付通知の修正候補は配布版Protocol `b597a4c` にない型を参照するため、対応するローカルProtocol候補のwire定義 `c8d6f7f` を試験中だけ参照した。試験後にRunnerの `Cargo.lock` が元と一致した。
- `git diff --check` が成功。候補差分のGit blobは `task_cli.rs` が `48ae3a2`、`lease_checkpoint.rs` が `25a6ea2`。

## Findings

- 先行の[ソース照合](20261206T165816Z-coordinator-finalizer-resume-response-loss.md)で未確認だった2箇所を局所試験で確認した。退避完了後のCLI再実行が最初の成功を再表示する挙動は確認できず、今回の試験では新しい再開要求として拒否された。旧Pushを再度行うケースは観測されなかった。
- Control Planeの実DB側は、別の[公開APIとDBの検証](../AWOP-09-19-C11-D2/20261206T181836Z-coordinator-finalizer-resume-http.md)で確認済み。今回の試験は署名済み配布物や共有Stagingの検証を含まない。

## Follow-up

- 署名済みRunnerをStagingのRust Control Planeに接続し、受付通知、通常タスクの受領、再接続を既存の検証先で確認する。
