# AWOP-09-19-C11-D1-R1 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／確定済みFinalizerの手動再送の訂正
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T22:40:49Z

## 実行結果

通常起動の手動Finalizerから、担当タスクとRunner Sessionに対応する確定済み結果を再送できる。命令と保存ダイジェストを照合し、未通知の場合は `ACCEPTED` または `DUPLICATE` を受けた後に通知済みを記録する。[元の実行記録](./20261203T153655Z-coordinator-rust-finalizer-manual-replay.md)

## 変更Path

- `crates/awop-runner/src/runtime/installed_finalizer.rs` と `crates/awop-runner/src/runtime/installed_finalizer/manual.rs`。

## 検証

- Runner `1699715` を基点とする作業ツリーで、`cargo test --locked --offline -j 2 -p awop-runner --lib finalizer` は当時16件成功。`git diff --check` 成功。既存Worktreeの通常起動への接続と、同じ命令を別Sessionで再取得した場合の局所検証は後続記録に記載した。[後続の実行記録](./20261203T164348Z-coordinator-finalizer-runner-correction.md)

## Findings

- 保存ダイジェストの破損、別実行、別ブランチを拒否した。配送が拒否された場合や送信中にSessionが変化した場合は未通知のまま保持した。

## Follow-up

- 結果不明の外部操作の照合と、署名済みRunnerからStagingへの割当取得・結果配送を確認する。
