# parity-old-workflow-stage-producers 実行Summary

- Task: parity-old-workflow-stage-producers
- Worker: slot-1
- Attempt: c6b55832-c15d-42fa-9726-0385b18f179d
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T15:10:42.033Z

## 実行結果

指定コミットの Runner 内では、旧通常サービスは外部から受信した Workflow を実行し、新 Rust の installed VM host は全段階を拒否することを確認した。各段階の上流生成者と旧試験ライブラリの全機能は、指定された Runner の読取範囲だけでは確定できない。

## 変更Path

- なし

## 検証

- git show / git grep at 84ab9b8 and f25d5bc: 指定版の Runner 内の配送・実行・試験参照を静的に照合した。テストや実装は実行していない。

## Findings

- 報告（未検証）: 【配送境界】旧 84ab9b8 の src/execution/runner-task-ingress-parsing.ts:700 は受信 payload の workflow を解析し、src/execution/runner-task-ingress.ts:747-752 は Workflow 付き command を dispatchTaskWorkflow に渡す。Runner 内で各段階の domain input を組み立てる証拠は確認できていない。したがって、受信者が Runner であることは確認できるが、上流の具体的な生成者はこの範囲から断定できない。
- 報告（未検証）: 【通常サービスの対応】旧 src/runtime/remote-cancel-production-host.ts:1263-1289 は通常 host と Owner 選択を構成し、src/runtime/task-workflow-dispatch.ts:24-63 は TaskExecutionBoundary を通じて実行し、認証済み構造化結果を読む。新 f25d5bc の crates/awop-runner/src/runtime/commands.rs:535-563 は host の workflow_allowed と execute を使うが、通常の InstalledVmTask は crates/awop-runner/src/runtime/installed_vm_task.rs:357-359 で常に false を返し、同:178-183 でも workflow 付き payload を除外する。結果として、旧版の Workflow 付き通常実行は新 installed VM service では到達できない。
- 報告（未検証）: 【Explore】旧 src/runtime/task-workflow-dispatch.ts:35-47 と src/runtime/task-workflow-host.ts:312-320 は受信済み EXPLORE を Owner の CLI に渡す。新 crates/awop-runner/src/workflow/dispatch.rs:78-84,151-180,236-245 に対応する処理はあるが、通常 host からの呼出元は確認できず、installed VM host は拒否する。旧 tests/integration/awop-04-13-runner-workflow.test.ts:231-238 はコマンドと結果を試験で直接作るもので、通常の上流生成者を証明しない。
- 報告（未検証）: 【Implement】旧 src/runtime/task-workflow-host.ts:322-334,382-383 は Worktree と内容を照合し、観測結果を実装結果へ付与する。新 crates/awop-runner/src/workflow/dispatch.rs:151-180,259-267 に対応する実装はあるが、通常 host に接続されていない。旧 tests/integration/awop-04-13-runner-workflow.test.ts:305-318 は試験自身が command と結果を注入する。
- 報告（未検証）: 【Validate】旧 src/runtime/task-workflow-host.ts:315-317,401-462 は TaskExecutionBoundary の子として固定対象の検証を実行し、内容と結果を結び付ける。新 crates/awop-runner/src/workflow/validation.rs:81-105,135-205 は同様の検証処理を持つが、通常呼出元は確認できない。旧 tests/integration/awop-04-13-runner-workflow.test.ts:69-70,83-87 は試験が Validation command と claim 応答を作り、同:110-140 は host や試験用 OS boundary を注入する。実際の検証 driver が存在することと、試験が上流配送を模擬することは別である。
- 報告（未検証）: 【Evaluate】旧 src/runtime/task-workflow-dispatch.ts:35-47 と src/runtime/task-workflow-host.ts:312-320 は受信済み EVALUATION を CLI に配送し、src/runtime/task-workflow-results.ts:113-126 は結果 ID を扱う。新 crates/awop-runner/src/workflow/dispatch.rs:78-84,151-180,236-245 に対応処理はあるが、通常 host は拒否する。旧 tests/unit/awop-04-13-runner-workflow.test.ts:371-372 の構築は試験データである。
- 報告（未検証）: 【Supervise】旧 src/runtime/task-workflow-host.ts:333-337,379-381 は Impact Review の内容識別子と変更の有無を確認する。新 crates/awop-runner/src/workflow/dispatch.rs:231-245,259-264 に対応処理はあるが、通常 host は拒否する。旧 tests/integration/awop-04-13-runner-workflow.test.ts:440-450 は Impact Review の input、command、結果を試験で注入しており、通常の上流生成経路の証拠ではない。src/initial-analysis/semantic-supervisor.ts:118 の SUPERVISION は別の initial-analysis 経路であり、Task Workflow の配送元と同一視できない。
- 報告（未検証）: 【新版の利用側】指定範囲の静的検索では crates/awop-runner/src/workflow/dispatch.rs:89 の汎用 execute と同:151 の execute_agent_in_worktree に通常サービスからの呼出しは見つからず、後者は同:628-645 の unit test から呼ばれる。validation.rs:81 の execute_in_worktree は workflow/content.rs:555,596 の試験から呼ばれる。workflow/mod.rs:4,7 の公開宣言は通常実行への接続を意味しない。なお ingress.rs:495-508 と transport/task_result.rs:238 に結果検証の通常参照はあり、Workflow 関連コードがすべて未使用という意味ではない。
- 報告（未検証）: 【未確定】旧試験に注入される具体例は確認したが、旧試験ライブラリ全体と各段階の上流生成者を網羅したとは言えない。また f25d5bc のツリーには旧 TypeScript ソースも残っているため、ここでの欠落判定は確認した Rust installed VM service の経路に限定する。

## Follow-up

- 各段階の上流生成者と旧試験ライブラリを確定するには、対象の Control Plane 側の指定コミット、該当ファイル、およびその読取許可が必要。
