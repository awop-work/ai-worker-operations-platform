# port-proof-runner-service 実行Summary

- Task: port-proof-runner-service
- Worker: slot-3
- Attempt: 4fd22dbd-d46e-47b8-83c0-014dd7271b65
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T01:16:02.217Z

## 実行結果

指定17ソースを機能群に整理し、既存台帳とCLI設定の一部を照合した。未判定機能すべての呼出経路と結果の比較、および単独APIの分類は未完了。

## 変更Path

- なし

## 検証

- git show / git grep on 84ab9b8 and f25d5bc: 読み取り専用のソース照合を実施。テスト、新しい環境、外部サービスは使用していない。
- source-behavior-index.tsv および関連調査記録の確認: 17ソースはいずれも部分照合として記録されている。候補位置や項目名の一致を移植完了とは判定していない。

## Findings

- 報告（未検証）: 機能群: 会話・CLIアダプターは approved-plan-context.ts、cli-availability-report.ts、conversation-path-boundary.ts、request-context-workspace.ts、runner-owner-cli-composition.ts、runner-cli-chat.ts、runner-conversation-production-host.ts。タスクとWorkflowは cli-task-transport.ts、task-workflow-host.ts、task-workflow-results.ts。常駐処理とVMは finalizer-production-loop.ts、initial-analysis-production-loop.ts、installed-vm-task-boundary.ts。導入・ローカル操作は installation-composition.ts、runner-app-uninstall.ts、runner-local-control.ts、runner-repository-setup.ts。既存の対応候補と照合状況は docs/migrations/rust/2026-11-30-parity/source-behavior-index.tsv:743–794 を参照。
- 報告（未検証）: 既知事項: 常駐タスクHTTPの2,380条件は runner-task-http-responses.md、会話結果の再送は runner-conversation-result-replay.md、Finalizer結果は runner-finalizer-results.md、初期解析の受領後通知は initial-analysis-claim-and-notification.md、AI設定と可用性は runner-local-configuration.md を参照。これらの事象を今回の新規発見として扱っていない。
- 報告（未検証）: 未判定の候補・通常CLI: 旧84ab9b8の src/runtime/main.ts:992 は runRunnerLocalControl を呼び、src/runtime/runner-local-control.ts:87–94 の ai-agent status は設定を読み、選択済みなら可用性を返す。旧 src/runtime/runner-ai-agent-settings.ts:20–34 は設定ファイル自体の所有者・権限等を検査する。配布f25d5bcの crates/awop-runner/src/main.rs:476–490 は agent_control に入り、runtime/status.rs:287–293 と186–192 は状態ディレクトリ自体の所有者・権限も検査する。したがって、設定ファイルは有効でディレクトリがグループ等からアクセス可能な場合、旧CLIは読取りを進め、Rust CLIは失敗する可能性がある。これは静的な分岐比較であり、両版の同一保存状態での実結果と既存台帳での重複有無は未確認。
- 報告（未検証）: 到達性の確認例: 旧84ab9b8では src/runtime/remote-cancel-production-host.ts:2097 から runRunnerCliChat、src/runtime/main.ts:1053 から createRunnerCliTaskHttpClient が呼ばれるため、これらを試験専用とは扱えない。個々の公開関数が通常サービス、試験、ライブラリのどれから呼ばれるかは、17ソース全体について未分類。

## Follow-up

- 残る機能について既存比較表を個別に読み、未判定の入力・保存状態ごとに両コミットの呼出元、分岐、戻り値を照合する。
- AI設定ディレクトリの権限差について既存比較結果の有無を確認し、同一のディレクトリ権限・有効な設定ファイルで両版のCLI出力を確認できる既存証拠を探す。
- 各exportの製品呼出元と試験呼出元を分離し、単独APIとしてのみ利用可能な機能を判定する。
