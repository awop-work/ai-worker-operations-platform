# Runnerの復旧照会と初期解析の停止

- Worker: coordinator
- Attempt: R1およびR7の第2回レビュー
- Outcome: partial
- Execution Repository: runner、control-plane
- Updated At: 2026-12-05T10:20:46Z

## 実行結果

初期解析の停止後に結果を確定できる条件と、復旧中のRunnerがControl Planeから取得できる情報を照合した。通常Runnerの実プロセスの停止確認と、同じFinalizer操作のGit結果の確認は残る。

## 検証

- R7では、通常のRust Runnerが子孫プロセスの観測器を渡さないことを `runtime.rs`（`862d1a0d`）と `process/supervisor.rs`（`6f33ca47`）で確認した。旧TypeScript `84ab9b8` はタイムアウト時にグループの終了を待たず、別経路では結果不明を保存する。Rustが停止を確認できない場合はJournalを確定せず、後続の初期解析を止める。[R7レビュー](20261205T101857Z-review-r7-normal-macos-process-observability-slot-2-attempt-02.md)
- R1のレビューでは、通常の復旧時に使うRunner側の呼び出し元が閲覧範囲外だった。Coordinatorが `runtime/recovery_session.rs`（`dcfbae95`）を補って読み、照会ごとの新しい操作IDを発行し、対象Taskの状態を取り出すことを確認した。Control Planeの `runner_task_read.rs`（`d17418ec`）が返すのもTaskのID、表示名、状態、受領可否である。[R1レビュー](20261205T101900Z-review-r1-current-recovery-authorization-slot-1-attempt-02.md)

## Findings

- R1で結果不明のFinalizer操作を確定するには、その操作に対応するGitの実状態と記録を照合する必要がある。現在のTask照会にはGitの結果が含まれないため、保留状態を維持する。
- R7の旧版と現行版には、停止確認が得られない場合の結果の保存時期に差がある。実機で停止が確認された結果としては扱わない。今回、成功済み試験の再実行やStagingでの実行は行っていない。

## 変更Path

製品コードの変更なし。
