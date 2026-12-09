# AWOP-09-22-C3 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／通常起動での判断待ち通知の配送の訂正
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T22:40:49Z

## 実行結果

通常のRunnerサービスが保存済み通知を認証済みメッセージ入口へ配送し、空の204の後に通知済みを記録する。送達が不明な場合は同じイベントIDと本文で再送する。[元の実行記録](./20261203T143725Z-coordinator-waiting-delivery.md)

## 変更Path

- `crates/awop-runner/src/runtime.rs`、`crates/awop-runner/src/runtime/task_waiting_delivery.rs`、`crates/awop-runner/src/transport/message.rs`。

## 検証

- Runner `1699715` を基点とする作業ツリーで、`cargo test --locked --offline -j 2 -p awop-runner --lib` は271件成功、失敗0、ignore指定3件。`git diff --check` 成功。HTTP応答は試験用ポートを使用した。

## Findings

- 本人、復元世代、Repositoryが異なる通知を拒否した。Workflowに由来する通知では、通知本体のClaim操作とJournalで照合した元の操作を使う。

## Follow-up

- 既存試験境界でのWorkerイベントの取込みと停止は後続記録に記載した。署名済みRunnerから実Control Planeへの配送を確認する。[Worker境界の検証](../AWOP-09-22-C3-D0/20261203T164348Z-coordinator-worker-decision-delivery-correction.md)
