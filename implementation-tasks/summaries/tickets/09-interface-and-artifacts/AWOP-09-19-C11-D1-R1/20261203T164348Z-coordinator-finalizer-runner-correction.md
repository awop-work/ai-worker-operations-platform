# AWOP-09-19-C11-D1-R1 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／通常起動と再接続時の確定結果
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T16:43:48Z

## 実行結果

[既存Worktreeの接続](./20261203T162806Z-coordinator-rust-installed-finalizer-ownership.md)と[確定済み結果の引継ぎ](./20261203T163410Z-coordinator-rust-finalizer-reclaimed-result.md)の手動記録を補足する。通常起動から保存済みの検証を使って既存Worktreeを開く経路と、同じ命令を再取得した現在のセッションで確定済み結果を再送する経路を実装した。

## 変更Path

- なし。元の実行記録に記載したRunnerの変更を参照。

## 検証

- `cargo test --locked --offline -j 2 -p awop-runner --lib finalizer -- --quiet` は18件成功。
- `cargo test --locked --offline -j 2 -p awop-runner --lib worktree` はWorkerが実行し、24件成功。
- `git diff --check` は成功。配布環境での検証は未実行。

## Findings

- `crates/awop-runner/src/runtime/installed_finalizer/ownership.rs` は登録、利用同意、作業範囲と検証済みJournalに基づき、既存Worktreeを照合する。
- `crates/awop-runner/src/runtime/installed_finalizer.rs` は再取得した同一の命令に対する確定結果を再送する。実行ID、復元世代、命令または保存ダイジェストが一致しない場合や結果不明の場合を拒否する試験を確認した。
- Control Planeの旧版 `26d9455` の `src/control-server/persistence/runner-finalizer-command-queue.ts` は、確定結果の重複判定より先に割当のセッションを照合する。

## Follow-up

- 結果不明の外部操作を観測し、署名済みRunnerからStagingへの配送を確認する。
