# AWOP-09-22-C3 保存済み判断待ち通知の配送

- Worker: Coordinator
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T14:37:25Z

## 実行結果

通常のRunnerサービスが、本人・Project・Repository・Task・Execution・Session・復元世代の一致する保存済み待機を確認し、既存の端末認証とメッセージ入口で配送する。Workflow由来の通知では通知本体のClaim操作と、Journalで照合した元Workflow操作を使い分ける。旧版のIDと内容で再送し、空の204を受けた後に元の保存内容が一致する場合だけ通知済みを記録する。

## 変更Path

- `crates/awop-runner/src/runtime.rs`
- `crates/awop-runner/src/runtime/task_waiting_delivery.rs`
- `crates/awop-runner/src/transport/message.rs`

## 検証

- Runner `1699715` の作業ツリーで `cargo test --locked --offline -j 2 -p awop-runner --lib` は271件成功、失敗0、ignore指定3件。受領・再開、Checkpoint、判断待ちを同じバイナリで検証した。
- 判断待ち試験は、正規のファイル読込と書込み、応答喪失後のイベント一致、204扱い後の送信済み状態、別の本人・復元世代・Repositoryの拒否、保存済みWorkflowを使った操作の照合を確認した。HTTP応答は試験用ポートを使用した。
- `git diff --check` は成功した。

## Follow-up

- 実Workerから新しい判断待ちを生成し、停止と保存を経て配送する接続を実証する。署名済みRunnerと実Control Planeで、通知の保存・再送・204を確認する。
