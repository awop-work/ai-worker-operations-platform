# review-runner-normal-host-units-dec02 実行Summary

- Task: review-runner-normal-host-units-dec02
- Worker: slot-1
- Attempt: c976b2e3-56c2-413e-a3d1-69794b5f5064
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-02T13:57:04.040Z

## 実行結果

旧Runner 84ab9b8とRust Runner f25d5bcについて、指定された7ファイルを利用者操作ごとに照合し、確認範囲と未判定条件を記録した。既存の比較結果を再利用し、試験は再実行していない。

## 変更Path

- なし

## 検証

- 再接続後の取消し整理: src/recovery/reconnect-reconcile-cleanup.ts:30 の cleanupSummary、:46 の cleanupFailure: Rust recovery/cancel_cleanup.rs:77,137 と recovery/installed_cleanup.rs:181,206。既存比較では一時停止失敗、待機失敗、停止結果不明の3条件で試行回数と受付停止が一致。最大4回、間隔5秒も一致した。実際の全プロセス消滅と作業ツリー整理の完了は、この比較だけでは未判定。根拠: docs/migrations/rust/2026-11-30-parity/runner-recovery-and-worker-events.md、requirements/05-local-runner.md:102。
- 再接続入力の識別: src/recovery/reconnect-reconcile-input.ts:240 の parseReconnectRequest、:279 の parseSession: 旧版は要求の許可フィールド、ID、世代とセッションを検査する。Rust recovery/local.rs:43,65 は保存Checkpoint・登録・現セッションから識別し、Runner ID、世代、セッション変更を検査する。既存比較ではCheckpoint読取りの不在・読取り不能・形式不正の結果が一致した。旧要求に余分なフィールドや不正な canceled 値を渡したとき、通常のRust入口で同じ拒否になるかは未判定。根拠: runner-recovery-and-worker-events.md。
- 中断後の再開: src/recovery/reconnect-reconcile.ts:250 の reconcileLoaded、:536 の observeJournal、:729 の handleCanceled: Rust recovery/local.rs:213、recovery/reconnect.rs:150、runtime/recovery_session.rs:60。既存の22条件では、同一タスクの古い実行・セッション・世代の未完了Journal行6条件を旧版は不一致として停止し、Rustのローカル照合は除外して通過した。現在の実行にCheckpointより1件多い開始済み命令では旧版が候補に加え、Rustは不一致で停止した。Rustの実タスク受領・再開は通常起動でHTTP送信前に停止するため、ローカル判定の通過を実機再開成功とは判定できない。根拠: runner-recovery-and-worker-events.tsv、findings.md:15、requirements/05-local-runner.md:119。
- 取消しに伴うリモート操作: src/cancel/remote-cancel-finalizer.ts の execute・pendingCommands・markResultSent: Rust cancel/remote_git.rs:350 はPRクローズ、ブランチ削除、Revert要求を分岐し、runtime.rs:1168 は通常サービスで installed_remote_cancel を起動する。既存の取消し配送比較では合成されたGit結果について結果配送・再送を確認しているが、これはControl Plane側の比較である。Runnerが実リモートで操作し、応答喪失後に実状態を確認して結果を保存・再送する一連の挙動は未判定。根拠: worktree-upgrade.md:46、cancel-recovery.md。
- Workflow命令の実行準備: src/runtime/task-workflow-host.ts:182 の observeTaskWorkflowContent とホスト経路: Rust workflow/content.rs:372、workflow/channel.rs:150、workflow/dispatch.rs:151。既存30条件では5段階の命令内容、結果ID、受理済み参照が一致し、旧版はプロンプト末尾、Rustは要求ファイル経由で渡した。ただし検証はCLI起動前まで。通常起動のRustは実行ホストを供給せず、命令取得と結果返送のループが動かない。実行完走と結果配送は未判定。根拠: runner-workflow-command-handover.md、findings.md:15。
- Workflow結果の認証と通知: src/runtime/task-workflow-results.ts:110 の runnerTaskResultId、:122 の bindHostWorkflowResultIdentity、:158 の parseWorkflowResult: Rust workflow/result.rs:22,36,43,85 は実行済み終端結果、stage・trace、結果IDと検証結果の再送IDを検査する。既存30条件では操作IDから生成する結果IDが一致した。ただし、その比較は命令準備までで、異なるtraceや非公開情報を含む結果の拒否後に通常経路が何を保存・送信するかは未判定。根拠: runner-workflow-command-handover.md。
- 会話命令の受領・結果再送: src/runtime/runner-conversation-production-host.ts:135 の createRunnerConversationProductionHost、:218 の createInstalledConversationCliSupervisor: Rust runtime.rs:1195 と runtime/installed_conversation.rs:119,429 が通常会話ループと保存結果の照合を担う。既存の会話HTTP比較では安全停止結果の配送・重複配送・照会の応答JSONは一致した。一方、同一世代での再接続や旧Journalに紐付け記録がない場合、Rustは保存済み結果の再送に進めない。通常のClaude会話で旧版が受理した本文だけのresultもRustでは受理できない条件がある。実際のCLIプロセスを伴う全会話の完走は未判定。根拠: runner-conversation-roundtrip.tsv、findings.md:19,22。

## Findings

- 報告（未検証）: 再接続Journalの判定差は同じ保存状態を使ったローカル比較で確認されているが、Rust側の実機再開全体を実証したものではない。
- 報告（未検証）: Workflowの命令準備で確認した一致と、通常起動で実行ホストが供給されない問題は区別する必要がある。
- 報告（未検証）: 再接続待機時、旧版は理由別の復旧手順を返すが、Rustの待機判定は理由のみを返す。旧標準GUIでの手順表示は未確認。根拠: docs/migrations/rust/2026-11-30-parity/result-code-comparisons.tsv、recovery/reconnect.rs:32,51。
- 報告（未検証）: 現在の作業ツリーは指定固定版と異なり未コミット差分もあるため、Runnerのコード確認には固定コミットの内容を使用した。

## Follow-up

- なし
