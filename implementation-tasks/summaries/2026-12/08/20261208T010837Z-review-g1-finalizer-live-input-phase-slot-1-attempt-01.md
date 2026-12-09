# review-g1-finalizer-live-input-phase 実行Summary

- Task: review-g1-finalizer-live-input-phase
- Worker: slot-1
- Attempt: 9ecb55e5-1af6-4516-8e0f-70e38d9d10d5
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T01:08:37.109Z

## 実行結果

固定コミットと指定Summaryの読み取りから、既存の停止済み対象が条件を満たせば、通常起動で一般Taskの自動実行が無効でもFinalizer復旧の照合に進めると判断した。一方、現行Staging記録には対象がなく、指定範囲だけでは一般Task実行以外に対象を作る既存入口の有無を確定できない。

## 変更Path

- なし

## 検証

- 固定コミット ecd2b5c7 と 70cb1fa の指定ソース、および指定された作業ツリー上のSummaryを読み取り: 実施。検証実行、外部接続、変更操作は行っていない。

## Findings

- 報告（未検証）: 観測事実: 指定のStaging記録では、awop-demoの一般Task、未完了Execution、有効Lease、Finalizer命令はいずれも0件。これは記録時点の集計であり、現在のDBを直接確認した結果ではない。根拠: spec/implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-21-C12-D1/20261208T002003Z-coordinator-current-staging-cli-notification.md。
- 報告（未検証）: 観測事実: BrowserからのFinalizer開始は、認証・Task認可・CSRF・実行許可に加え、現行version、操作可能な表示、実行中ステップがないこと、最初の未成功ステップが操作指定と一致するPENDINGであることを要求する。TaskはREVIEWまたはWAITING、ExecutionはSTARTINGまたはRUNNINGで、現在のRestore Generation、承認済みContract、ACTIVEなVerification Snapshot、検証済みかつ無効化されていない最新CheckpointとRunner・Session・Base Commitの一致が必要。対象BranchはBase Branchと異なる必要がある。根拠: control-plane/crates/awop-control-plane/src/browser_finalizer_start.rs。
- 報告（未検証）: 観測事実: 通常の操作順はCOMMIT、PUSH、DRAFT_PRで、後続は同一Snapshot・Execution・Generationに対応する成功済みの先行結果と整合する必要がある。復旧後にDRAFT_PRへ進む場合も、過去のCOMMITとPUSH、および復旧証拠の照合が必要。根拠: control-plane/crates/awop-control-plane/src/browser_finalizer_start.rs、browser_finalizer_resume.rs。
- 報告（未検証）: 観測事実: 停止済みFinalizerの照合対象はPUSHまたはDRAFT_PRで、旧命令が期限切れCLAIMEDまたはSAFE_STOPPEDであること、旧Sessionの終了、旧Leaseの解放等、同じRunner・担当者・Generation・Claimとの整合、競合する新しいExecutionや未解放Leaseがないことなどを要求する。復旧後の継続では新旧Sessionと確認済みのRunner由来RECONCILIATION証拠も照合する。根拠: control-plane/crates/awop-control-plane/src/runner_finalizer_queue.rs、browser_finalizer_resume.rs。
- 報告（未検証）: 観測事実: Runnerの通常起動では一般Taskの自動実行用TaskHostがなくても、停止済みCheckpointがありTask表示がWAITINGまたはREVIEWならFinalizer復旧の照合経路に入る。現在のBinding、Checkpoint、Journal、旧操作、所有Worktreeを照合し、読み取りと確認を行う。新規RESUMEの操作ID保存はWAITINGかつ現行Checkpointを要求する。根拠: runner/crates/awop-runner/src/runtime.rs、runtime/recovery_session.rs。
- 報告（未検証）: 観測事実: 指定Summaryは、通常起動で一般Taskの命令を実行するTaskHostが構成されないことと、明示的なTask受領・再開要求のCLIが存在することを記録している。受領要求の存在だけでは、Finalizerに必要な検証済みCheckpointや操作履歴を生成できるとは言えない。根拠: spec/implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-11/20261208T010153Z-coordinator-normal-task-execution-boundary.md。
- 報告（未検証）: 未解決: 指定範囲内の開始・Queue・復旧経路はいずれも既存Task、Execution、Checkpoint、Snapshot、操作履歴などを前提とする。したがって現行記録の0件状態からそれらだけで復旧対象を生み出す入口は確認できない。ただし、Task作成からCheckpoint・検証までの全入口は指定読取範囲に含まれないため、一般Task実行の解放が唯一の方法とも、別の既存入口が存在しないとも断定できない。

## Follow-up

- 唯一の経路かを確定するには、Task作成・明示的受領・Checkpoint登録・Verification Snapshot生成の固定コミット上の入口を読取範囲に追加する必要がある。
