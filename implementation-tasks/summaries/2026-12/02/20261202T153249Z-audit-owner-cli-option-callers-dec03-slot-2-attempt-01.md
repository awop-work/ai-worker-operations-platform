# audit-owner-cli-option-callers-dec03 実行Summary

- Task: audit-owner-cli-option-callers-dec03
- Worker: slot-2
- Attempt: 94768770-8e2b-4c3d-93e8-4ac48e557f18
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T15:32:49.789Z

## 実行結果

旧版の通常サービス起動では、CLIの上書き用 adapterOptions は設定されず、選択されたプロバイダだけが渡される。Rustの会話は既定のCLI設定を使う実行処理を持つ一方、Workflowの引数準備とWorktree内実行関数は通常起動への接続を確認できなかった。既存の比較結果は引数・要求の準備までを示し、AI CLIの実行完走を示していない。

## 変更Path

- なし

## 検証

- git grep -n -E 'createRunnerOwnerCliSupervisor|prepareRunnerOwnerCliWorkflow|conversationCliAdapterOptions' 84ab9b8 -- src: 旧版の製品呼出元を確認。会話用の2呼出しは provider、共通 adapterOptions、既定cwd、失敗観測、任意のexecutionRoot、承認済み計画の取得関数を渡す。設定確認の2呼出しは provider のみ。Workflowは selection、stage、prompt、resultFile、adapterOptions、初期解析は selection、SUPERVISION、prompt、resultFile、adapterOptions を渡す。根拠: src/runtime/remote-cancel-production-host.ts:838,934,942,1250,1268、src/runtime/runner-local-control.ts:83、src/runtime/task-workflow-host.ts:319、src/initial-analysis/semantic-supervisor.ts:117。
- 旧版の通常サービス起動とCLIオプションの原典を照合: src/runtime/main.ts:1476,1521 の通常サービス起動は conversationCliProvider のみを設定する。host側は taskHost または service の conversationCliAdapterOptions を選ぶが、この通常起動では undefined。したがって executable、args、authArgs、versionArgs、authenticationProbe、context、contextProvider、maxContextBytes、maxOutputBytes、stopGraceMs、cwd、environment、requestSerializer、outputParser は上書き指定されない。会話のcwdは別引数の既定workspaceまたはbinding-owned executionRootで設定される。注入可能なホストでは値を渡せるが、それは通常起動で値が設定された証拠ではない。
- 旧版 prepareLocalCliWorkflow と Rust f25d5bc のCLI準備・実行経路を照合: 旧Workflow準備は args の指定を拒否し、executable は既定の codex または claude と異なる場合に拒否する。他の会話用オプションはWorkflow引数の組立てに使わない（src/runtime/cli-adapters/local-cli-adapter.ts:927）。Rustの prepare_workflow はオプション引数を受けず、Codexには実装段階で workspace-write、その他で read-only を、Claudeには実装段階のみを許可する（crates/awop-runner/src/cli_adapters/mod.rs:530、codex.rs:39、claude.rs:30）。これは準備処理であり、それ自体はプロセスを起動しない。
- git grep -n -E 'execute_agent_in_worktree|workflow::dispatch::execute|dispatch::execute\(|dispatch::execute_agent|AgentWorktree' f25d5bc -- crates: RustのWorktree内Workflow実行関数は準備した executable と args を Boundary.observe に渡せるが、呼出し4箇所はいずれも試験内で、通常起動からの呼出しは確認できない（crates/awop-runner/src/workflow/dispatch.rs:151,245,295）。既存資料 docs/migrations/rust/2026-11-30-parity/runner-workflow-command-handover.md:3,7,10,14 は30条件の要求・プロンプト照合を記録し、CLI起動・実行結果は対象外と明示している。runner-workflow-arguments.tsv は既定引数の準備結果の一致を記録する。
- Rust f25d5bc の会話ホストとプロセス実行処理、および既存の実行記録を照合: 会話ホストは条件を満たすと execute_conversation を呼び、可用性確認後に固定の codex または claude と既定引数を process_io::execute に渡す。環境の追加指定は空、出力上限は128 KiB、停止関連の時間は各2秒（crates/awop-runner/src/conversation/host.rs:450、cli_adapters/mod.rs:400,423,450）。実行処理への経路の存在と、実機でのCLI実行完走は別である。既存資料 runner.md:3,16 と test-executions.md:37 は、経路の存在や試験成功を通常起動の全結果の確認とは扱っていない。

## Findings

- なし

## Follow-up

- 通常起動で会話CLIが実際に起動・完走した個別の実行結果は、今回確認した既存資料からは確定できなかった。新たな実行や環境構築は依頼範囲外のため行っていない。
