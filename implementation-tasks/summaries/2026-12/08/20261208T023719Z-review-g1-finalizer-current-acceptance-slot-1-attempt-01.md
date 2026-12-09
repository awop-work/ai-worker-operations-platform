# review-g1-finalizer-current-acceptance 実行Summary

- Task: review-g1-finalizer-current-acceptance
- Worker: slot-1
- Attempt: f000b719-158d-49c4-a05d-96f06ed65d16
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-08T02:37:19.800Z

## 実行結果

既存の局所HTTPS・実DB試験は、完了済みPushの観測と復旧通知の重複防止を示す。Control Plane ecd2b5c7には、その証拠を明示的なResumeと配布drainに消費する経路と対応試験がある。一方、Runner 5375901のGitオブジェクトが手元になく、対象版との直接照合は完了できない。署名済みRunnerと現行Stagingを通した再現も未実施であり、R1の残条件全体を完了とは判定できない。

## 変更Path

- なし

## 検証

- git cat-file -t 5375901: Runnerリポジトリに指定オブジェクトが存在せず、対象版の直接確認は不可。
- git cat-file -t ecd2b5c7: Control Planeの対象コミットを参照でき、指定範囲内のコードと試験を読み取りで照合した。
- 既存のCoordinator検証記録の確認: 局所HTTPS・隔離PostgreSQLでの復旧通知再送試験、およびResumeとdrainの実DB試験の成功記録を確認。今回テストは再実行していない。

## Findings

- 報告（未検証）: 観測事実: requirements/05-local-runner.md:119-125は、同一RunnerのCheckpoint・Worktree・操作履歴を照合し、新Executionとして安全確認後に再開することを求める。指定されたrequirements/07-git-integration.mdは存在せず、その文書との照合はできなかった。
- 報告（未検証）: 観測事実: Runnerの現作業ツリーではcrates/awop-runner/src/runtime.rs:305-335から停止済みCheckpointのFinalizer観測へ進み、runtime/recovery_session.rs:218以降が候補と観測を扱う。finalizer.rs:738のrecovery_observation_confirms_only_exact_state_without_effectsはCommit・Push・Draft PRの状態照合を扱い、runtime/lease_checkpoint.rs:577の試験は停止時の復旧可能なCheckpointを扱う。ただし現作業ツリーは5375901と確認できていない。
- 報告（未検証）: 観測事実: implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-19-C11-D1-R1/20261207T064444Z-coordinator-runner-finalizer-db-reconciliation.mdは、通常起動経路の局所試験で完了済みPushを観測し、CONFIRMの応答喪失後に同じ要求を再送してRECORDEDからDUPLICATEとなり、証拠と監査が各1件、Git書き込み0件だったと記録する。Task表示などには合成fixtureを使用しており、Resumeから実際の後続Git操作までの通し試験ではない。
- 報告（未検証）: 観測事実: Control Plane ecd2b5c7のcrates/awop-control-plane/src/runner_finalizer_queue.rs:63-97、331-435、522-627は、認証済み復旧要求を確認して旧割当の証拠を保存し、明示的Resume時に再照合する。同版runner_finalizer_queue_test.rs:22のfinalizer_resume_requires_intact_evidenceは証拠の欠落・改変、Resume、完了段階の引継ぎとdrain判定を扱う。runner_finalizer_queue_test.rs:480、625、753の各試験は手動再開準備、結果不明、期限切れ旧割当のREAD・CONFIRMを扱う。
- 報告（未検証）: 観測事実: 同版runner_finalizer_queue.rs:103-269のdrain判定は、適用済みResume証拠と旧割当を照合して該当行を除外し、bin/awop-db.rs:286から消費される。D2の20261205T235318Z-coordinator-finalizer-continuation-and-drain.mdと20261206T053745Z-coordinator-finalizer-release-recovery.mdは、旧Commit・Push完了ならDraft PRのみを許可し、証拠欠落や新規未完了命令は排出を保留する実DB試験の成功を記録する。公開HTTPから署名済みRunnerまでの通し試験は未実施と記録されている。
- 報告（未検証）: 版の留保: docs/migrations/rust/compatibility-matrix.md:40、255、267は、稼働Runner 0.2.6のソースを70cb1fa、5375901を0.2.7のmain取込として区別する。D1-R1の20261208T011508Z-coordinator-staging-finalizer-and-analysis-scope.mdは0.2.6の復旧コードと局所試験版の一部一致を記録するが、5375901全体を今回直接検証した証拠にはならない。

## Follow-up

- Runner 5375901の対象ソースまたは同一Git treeを示す検証可能なローカル証拠を提示し、通常起動から観測・通知・Resume後の消費までを既存試験版と照合する。
- 一般TaskのStaging実機再現は別フェーズとして、署名済みRunnerとControl Plane ecd2b5c7で完了済みGit操作を含むCheckpointからResumeし、完了操作が再発行されず復旧待ちとdrainが解消する証拠を取得する。
- 指定されたGit要件文書の正しい所在または本文を提示する。
