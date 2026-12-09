# AWOP-09-22-C3-D0 実行Summary

- Task: AWOP-09-22-C3-D0
- Worker: Coordinator
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03 16:06:38 UTC

## 実行結果

Rust Runnerは、既存の認証済みWorkerイベントを実行中と終了直前に読み、部分結果を受領元CLIに保存する。判断要求では同じExecutionを既存の停止処理で止め、プロセス・ゲスト・共有資源の解放を確認してから通知と待機状態を保存する。不正なイベントや保存できない部分結果では実行を止める。停止が確認できた場合に判断を通知する。

新規Worker通知では、停止結果がJournalにあることを確認してから、既存のWAITINGイベントに形式検証済みの通知を載せる。Control Planeが受領したあとに停止結果を配送する。Workflow由来の命令はJournalで照合し、判断の受付には元のCLI受領Operation IDを渡す。保存済みの旧形式の待機イベントは元の本文で再送する。

## 変更Path

- Runner: `crates/awop-runner/src/state/cli_task.rs`、`security/vm_boundary.rs`、`execution/vm_fixture.rs`、`execution/stop.rs`、`runtime/installed_vm_task.rs`、`runtime/task_waiting_delivery.rs`、`runtime/result.rs`、`runtime.rs`。後半のパスは同じcrateの `src/` 配下。
- Control Plane: `crates/awop-control-plane/src/runner_task_checkpoint_store.rs` の既存結合テスト。

## 検証

- Runnerの `cargo test --locked --offline -j 2 -p awop-runner --lib` は277件成功、失敗0件、ignore指定3件。イベントの順序、不正な入力と保存失敗、同一イベントの再送、別の本人・Session・世代、停止結果の保存とWAITING受付の順序を局所試験で確認した。
- 旧Runner配布物のProtocolパーサーで部分結果・判断要求を実行し、正規化JSONとRustの保存文字列を比較した。
- Control Planeは既存ローカルPostgreSQLの隔離DBに80件のMigrationを適用・照合。公開HTTPハンドラーからWAITING、停止結果、判断回答を通す試験1件が成功した。元の受付操作が違う通知と受付前の停止結果を拒否し、WAITINGと停止結果の再送、Lease解放、同一回答の再送を確認した。検証後に隔離DBを削除した。
- RunnerとControl Planeの `git diff --check` は成功。

## Follow-up

- 現行のVMイベント取込みは既存の試験実行境界に接続した。署名済みRunnerの通常起動とStagingで、実Workerから判断待ち、回答、再開までの一連の検証は残る。
