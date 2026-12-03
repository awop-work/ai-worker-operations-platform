# r2-r5-operating-paths-v7 実行Summary

- Task: r2-r5-operating-paths-v7
- Worker: slot-1
- Attempt: 2217da0f-1883-462a-b9fc-b9e67a92527e
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T05:54:27.136Z

## 実行結果

R2・R5で部分照合とされる14旧ソースを特定し、利用者操作ごとに既存証拠と確認済みの差を整理した。通常Workflowの実行、リポジトリ作業場所の準備、会話結果の再送などに既報の欠落がある。14ファイルの全分岐と実行経路の原典照合は完了していないため、追加の欠落がないとは判定できない。

## 変更Path

- なし

## 検証

- 読取専用の原典・既存証拠の照合: 試験、環境構築、外部接続、ファイル変更は行っていない。実測値は既存資料の記録であり、今回再実行した結果ではない。

## Findings

- 報告（未検証）: 登録・資格更新：旧 src/credentials/credential-contract.ts、credential-lifecycle.ts、credential-validation.ts と Rust crates/awop-runner/src/identity/credential.rs、credential_rotation.rs、credential_lifecycle.rs、credential_reauthentication.rs が対象。既存の runner-registration.md ではアプリ登録21条件、再認証8条件、資格期限確認・更新・再認証87操作を比較し、記録された公開結果と要求順序は一致した。一部の同時要求や業務入口、実Keychainは比較対象外であり、3ファイル全体の同等性は未確定。
- 報告（未検証）: セッション：旧 src/transport/transport-session-guards.ts、transport-session-protocol.ts、transport-session.ts と Rust crates/awop-runner/src/transport/session.rs、message.rs が対象。runner-heartbeat-and-lease.md の410条件・5,064時点では更新時刻と失効が一致した。一方、旧版はheartbeatとlease更新を直列送信し、Rustは並行送信する。通常サーバーが返す204以外のJSON付き2xxでは旧版がlease更新成功、Rustが失敗とした。セッション検査・全メッセージ種別・復旧の網羅は未確認。
- 報告（未検証）: リポジトリ設定：旧 src/runtime/runner-repository-setup.ts と Rust crates/awop-runner/src/identity/repository_setup.rs、runtime/app.rs が対象。verdict-details.md:39 によると、登録・同意保存後にRustは作業ディレクトリ解決に必要なremote記録を作らず、空の保存先で直後の解決が失敗した。既存remote記録がある端末すべてに失敗するとまでは示していない。誤選択や交換途中の障害の同等性も未確認。
- 報告（未検証）: タスクCLI通信：旧 src/runtime/cli-task-transport.ts と Rust crates/awop-runner/src/transport/cli_task_read.rs、runtime/task_cli.rs、runtime/task_decision_cli.rs が対象。runner-task-http-responses.md では一覧・受領・再開・回答・紐付けの安定セッション2,090条件が一致。資格取得中のセッション交代145条件では旧版が送信しRustは送信前に停止した。応答直前の交代でもエラー処理順が異なる。一時接続とタイムアウトは未照合。
- 報告（未検証）: 会話と通信：旧 src/runtime/runner-conversation-production-host.ts、src/transport/conversation-transport-http.ts と Rust crates/awop-runner/src/conversation/host.rs、runtime/installed_conversation.rs、transport/conversation.rs が対象。runner-conversation-result-replay.md では保存済み受付成功11条件を旧版は再送でき、Rustは送信前に形式エラー。影響分析成功の再送はRustが状態を変更し、適用済み結果と競合した。runner.md は通常のClaude会話出力にも差を記録する。これらは通信・ホスト全体の障害復旧の網羅を意味しない。
- 報告（未検証）: 会話のパス境界とCLI構成：旧 src/runtime/cli-adapters/conversation-path-boundary.ts、runner-owner-cli-composition.ts と Rust crates/awop-runner/src/conversation/data_policy.rs、conversation/host.rs、workflow/dispatch.rs が対象。runner-local-configuration.md では2プロバイダーのWorkflow引数130条件中、許可25件の実行名・引数・入力が一致し、105件は両版が拒否した。これはパス境界の全分岐や通常起動でのCLI実行の証明ではなく、パス許可・拒否と構成失敗時の対応は未確定。
- 報告（未検証）: Workflowホスト・結果：旧 src/runtime/task-workflow-host.ts、task-workflow-results.ts と Rust crates/awop-runner/src/workflow/channel.rs、dispatch.rs、result.rs、execution/ingress.rs が対象。runner-workflow-command-handover.md の30条件では準備済み命令・結果ID・参照が一致したが、CLI起動は対象外。verdict-details.md:11,15 は配布Runnerの通常実行ホストがWorkflow付き命令を拒否し、5段階を実行に渡せないと記録する。all-findings.md:71 は評価結果の検証記録33条件をRustが拒否する差も記録する。結果の全形式と配送・復旧は未網羅。

## Follow-up

- 14ファイルの各通常入口について、既存比較表から対象条件を原典の実行分岐までたどり、特にパス境界、セッション再接続、リポジトリ設定の失敗、Workflow結果の受理・再送を照合する。
- 比較対象は既存資料の旧Runner 84ab9b8 と配布Rust f25d5bc を基本とする。現在の作業ツリーとの差や署名済み0.2.1固有の追加差分を結論へ適用する場合は、対象スナップショットを別途確認する。
