# compare-runner-command-composition-dec02 実行Summary

- Task: compare-runner-command-composition-dec02
- Worker: slot-3
- Attempt: 46f1ee3a-dab0-4532-b234-85ebd64bca93
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T14:07:39.951Z

## 実行結果

保存済みの実測と8ソースの公開定義を確認した。実行枠120条件および安定セッションのタスク通信2,090条件では比較結果が一致している。一方、全exportの独立した責務について旧版とRustの関数・行を対応付ける作業は完了しておらず、製品全体の同等性は判定できない。新規の挙動差は確認していない。

## 変更Path

- なし

## 検証

- execution-slots-queue.ts の公開定義と保存済み execution-slot-comparisons.tsv を照合: 旧 RunnerExecutionSlotsQueue は src/execution/execution-slots-queue.ts:545。保存済み120条件では開始順、重複時 busy、受付終了時 closed が一致。例として既定上限でスキャン3件なら最初に2件、完了後に3件目が開始する。認可の更新・失効を含む全exportとRust関数の対応は未完了。
- runner-task-ingress-durable.ts と Rust execution/ingress.rs を確認: 旧 durableIntentInput は src/execution/runner-task-ingress-durable.ts:163、durableResultInput は同:194、resultForReplay は同:429。Rust の replay_task_result は crates/awop-runner/src/execution/ingress.rs:390、receive は同:426。保存結果の各形式と再送時の全分岐の対応は未確定。旧 tests/unit/awop-04-13-runner-workflow.test.ts:36 は保持資源の検証を含むが、今回その実測値とRust側の対応を照合できていない。
- runner-task-ingress-parsing.ts と Rust execution/ingress.rs を確認: 旧 parseAcceptedCommand は src/execution/runner-task-ingress-parsing.ts:572、buildTaskExecutionInput は同:747。Rust identity は crates/awop-runner/src/execution/ingress.rs:38、task は同:225。旧 tests/unit/awop-04-13-runner-workflow.test.ts:158 は workflow identity 不一致を対象とする。各入力フィールド、オプション、拒否順の対応と観測値は未照合。
- task-execution-contract.ts と保存済み runner-route-wiring.md を確認: 旧 isGuestTaskReleased と areVmTaskResourcesReleased は src/execution/task-execution-contract.ts:147,153。旧親CLI試験 tests/integration/parent-cli-task-gate/parent-cli-production-entry.test.ts:226 の INTERRUPTED / SAFE_STOP は試験用停止結果であり、実資源の解放を証明しない。Rust側の各解放証拠と結果生成の対応は未確定。
- task-execution-process.ts と Rust installed_vm_task.rs を確認: 旧 startTaskExecutionProcess、readTaskExecutionOsResult、requestTaskExecutionOsStop は src/execution/task-execution-process.ts:235,341,394。Rust の通常ホスト実行・取消入口は crates/awop-runner/src/runtime/installed_vm_task.rs:411,514。開始・終了・停止の各待機結果と実プロセス解放の対応は未照合。
- task-execution-provider-permission-input.ts の公開定義を確認: 旧 prepareProviderPermission、providerPermissionCurrentReadRequest、providerPermissionSnapshotsMatch は src/execution/task-execution-provider-permission-input.ts:245,285,299。保存済み grouped-source-reviews-dec02.tsv:16 はRustの旧権限値ダイジェスト互換処理を記録するが、現在値の再取得と途中変更時の判定を関数単位で照合できていない。
- task-execution.ts と保存済み runner-recovery-and-worker-events.md を確認: 旧 createTaskExecutionBoundary は src/execution/task-execution.ts:197、Rust通常ホストの execute は crates/awop-runner/src/runtime/installed_vm_task.rs:411。保存済み比較ではWorkerイベント22入力の採否は一致し、受理17・拒否5。Rustホストからイベント取得関数への呼出元は保存済み調査で見つからず、旧通常AI CLIが当該通知を生成する条件は未確認。準備から停止までの全責務の対応は未完了。
- cli-task-transport.ts と保存済み runner-task-http-responses.md を確認: 旧 createRunnerCliTaskHttpClient は src/runtime/cli-task-transport.ts:293。Rust read、claim、answer は crates/awop-runner/src/transport/cli_task_read.rs:218,293,340。保存済み実測では安定セッション2,090条件で送信回数・要求本文・戻り値またはエラー分類が一致。セッション交代290条件では検出時点が異なる既知の比較結果がある。タイムアウトは未確認。

## Findings

- なし

## Follow-up

- 8ソースの残るexportを責務ごとにRust側の関数・行と対応付け、保存済みのテスト結果または通常呼出経路の不在を確認する。
- 固定版 84ab9b8 / f25d5bc であることは今回Git操作を行わない制約の下、保存済み比較記録の記載に依拠した。作業ツリーと固定版の一致は独立に検証していない。
