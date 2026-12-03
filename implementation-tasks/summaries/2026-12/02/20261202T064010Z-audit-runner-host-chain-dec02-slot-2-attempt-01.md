# audit-runner-host-chain-dec02 実行Summary

- Task: audit-runner-host-chain-dec02
- Worker: slot-2
- Attempt: f0ad1b45-64ee-4ccb-a612-129b306f4a18
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T06:40:10.949Z

## 実行結果

固定版の旧Runner 84ab9b8 とRust Runner f25d5bc、および指定された比較記録を読み取り、主要経路を照合した。5ファイルの概要と既存検証の適用範囲は整理できたが、全分岐と実行完走の同等性は未判定。

| 旧ファイル・製品機能 | 旧／Rustの対応と既存検証 | 残る独立した条件 |
| --- | --- | --- |
| `src/runtime/cli-adapters/runner-owner-cli-composition.ts:96,137,155`：CLI選択と会話・ワークフロー準備 | 旧版は設定されたCODEX／CLAUDE_CODEで会話アダプターを作り、タスクでは保存済みclaimのclientを選ぶ（`remote-cancel-production-host.ts:930,1268`）。Rustは会話用の設定を `runtime/installed_conversation.rs:50`、タスクの所有者・client照合を `workflow/dispatch.rs:51,151` で扱う。既存の命令引渡し30条件は5段階、既存ID、日本語、操作ID長を含む。 | CLI別の実プロセス起動・出力・終了の全条件は30条件の対象外。設定変更中の選択も未照合。 |
| `src/runtime/task-workflow-host.ts:293,365`：要求ファイル準備と結果読取 | 旧版はworktreeと所有者を確認しnonce付き要求を作成、結果のnonce・ID・内容を検証する。Rustの対応は `workflow/channel.rs:150`、`workflow/dispatch.rs:151`、`workflow/validation.rs:128`。30条件では命令、結果ID、既存参照と影響レビュー案内が一致した。 | ファイル差替え、worktree変更、実行前後の内容証明、失敗時cleanupの全条件は独立して未照合。30条件はAI CLI起動の証拠ではない。 |
| `src/runtime/task-workflow-results.ts:110,122,158,179,203`：結果ID、trace、認証済み命令、CLI結果 | 旧版は操作IDから結果IDを作り、VALIDATIONの再送別名を結び、失敗をCLI結果に反映する。Rustは `workflow/result.rs:43,94` と `workflow/validation.rs:189` に対応処理がある。30条件は引渡し時のIDと既存参照の一致を確認。 | 不正trace、プライバシー拒否、全失敗結果と認証済み命令の配送までの同等性は未照合。 |
| `src/runtime/runner-conversation-production-host.ts:135,218`：会話命令の受領、ローカルCLI実行、結果配送 | 旧版はtransport、journal、supervisorを組み合わせ、登録とrepository bindingを再確認して応答する。Rustは `runtime/installed_conversation.rs:288,408,480` と `conversation/host.rs:400`。既存の保存結果64通りと返答346条件を流用できる。 | 実CLIの全失敗・停止・登録変更条件、および認証済みVPSへの再配送は未確認。保存済み受付結果11条件はRustが送信前に拒否する既知差がある。 |
| `src/runtime/cli-task-transport.ts:293,606`：claim、一覧、binding解決、回答 | 旧版とRust `transport/cli_task_read.rs:218,257,293,340,390` の公開クライアントを比較した記録がある。安定セッション2,090条件では要求・送信回数・結果が一致。 | 旧版の一時セッション経路、通信タイムアウト、実資格ストアとVPSを介した動作は既存比較の対象外。 |

## 変更Path

- なし

## 検証

- 固定コミットの git show / git grep、および指定比較記録の読取: 読取のみ。既存試験は再実行していない。作業ツリーHEADは固定Rustコミットと異なるため、製品コードの照合には固定コミットを使用した。

## Findings

- 報告（未検証）: 接続状態：旧版 `src/execution/runner-task-ingress.ts:4,748` は `dispatchTaskWorkflow` を呼び、通常構成は `src/runtime/remote-cancel-production-host.ts:1268` でworkflow hostを供給する。Rustの `workflow/dispatch.rs:151` の実行関数について、指定範囲の固定版検索では製品呼出しを確認できず、見つかった呼出しはテスト内だった。したがって両版を単に未接続のライブラリ同士とは扱えない。ただし旧版の実行完走はこの読取だけでは実証していない。
- 報告（未検証）: CLIと段階の分岐：旧版 `task-workflow-dispatch.ts:35` はVALIDATIONをリポジトリコマンドに限定し、Claudeの非IMPLEMENTATIONを拒否する。Rust `workflow/dispatch.rs:103,165` もVALIDATIONを別経路に分け、Claudeの非IMPLEMENTATIONを拒否する。これは分岐の照合であり、プロセス完走の比較ではない。
- 報告（未検証）: 会話結果再送：指定記録によると、同一セッションで保存済み受付成功11条件を旧 `runner-conversation.ts:666` は元のSUCCEEDEDで返す一方、Rust `conversation/host.rs:400` は状態変更後に検証で拒否され配送できない。影響分析成功はRustがDUPLICATEに変更し、適用済み結果と競合する。
- 報告（未検証）: セッション交代：旧 `cli-task-transport.ts:335,396,472` は資格取得中の交代後も送信し、HTTPエラーを先に返す。Rust `transport/cli_task_read.rs:390,404,410` は資格取得後とHTTP応答後に交代を確認する。既存の各145条件で、それぞれ送信回数または返すエラーの順序に差がある。

## Follow-up

- 未判定を解消するには、固定版のtask ingressから結果配送までの全呼出しと、各ホストの拒否・cleanup条件を追加で照合する。新たな試験の実行は本依頼の制約に含まれない。
