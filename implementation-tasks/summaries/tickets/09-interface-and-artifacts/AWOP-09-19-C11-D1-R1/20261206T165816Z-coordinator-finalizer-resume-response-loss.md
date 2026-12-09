# AWOP-09-19-C11-D1-R1 実行Summary

- Worker: Coordinator
- Attempt: 明示再開の応答喪失と旧Finalizerの再送を照合
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-06T16:58:16Z

## 実行結果

Runner `6c62899` とControl Plane `7712161` のソースを照合した。旧Checkpointが残る間、同じRunnerセッションの再試行は元の操作IDを再利用する。Control Planeは同じ要求に既存Executionを返す。Runnerは応答とローカル証拠を再確認して旧Checkpointを退避し、旧FinalizerのJournal行を保持する。

退避を終えた直後にCLIへの応答が途切れると、操作IDを省略した次の `task resume` は新しい操作IDを生成し、保存済みの新Executionを前回Executionに選ぶ。Control Planeは実行中のタスクへの新規再開を拒否するため、この条件で旧操作をもう一度発行する経路は確認されなかった。次回CLIから元の受理結果を確認できるかは残件。

## 変更Path

- 製品コードの変更なし。

## 検証

- Runner `6c62899` の `crates/awop-runner/src/runtime/task_cli.rs:199-208,325-378,408-469,488-503`、`runtime/recovery_session.rs:317-355`、`recovery/local.rs:532-565` を確認。
- Control Plane `7712161` の `crates/awop-control-plane/src/runner_task_receipt.rs:153-176,328-363` と `runner_task_resume.rs:40-49` を確認。既存操作の再送は同じ要求とRunnerセッションを求め、新規再開はタスクが待機中であることを求める。
- 既存試験は旧Journalの不変性、証拠の不一致拒否、通常Checkpointでの同一操作ID再送をカバーする。Finalizerの公開CLIで受理直後・退避直後に応答を失う試験は確認できず、今回の照合では実行していない。

## Findings

- 同じ操作IDでの再送と、Checkpoint退避後に新しいCLI操作が選ばれる場合を区別する。後者で重複が起きたという実行結果はない。
- Specialistは固定版を確認した。レビュー契約に誤記したTransportパスがあり、実装の所在は `crates/awop-runner/src/transport/cli_task_read.rs`。報告はpartialで、対象機能の受入は保留。

## Follow-up

- 既存のローカル試験環境で、同じRunnerセッションの送信応答喪失と、退避後のCLI応答喪失を検証する。実際のCommit、Push、Draft PRは行わない。
