# migration-source-verdict-001 実行Summary

- Task: migration-source-verdict-001
- Worker: slot-1
- Attempt: b0d6531a-d49c-430b-b431-99bbb26dc703
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T15:44:52.390Z

## 実行結果

固定コミット 84ab9b8 と f25d5bc のソースから15ファイルの責務と配布側の対応候補を確認した。ただし、各失敗分岐と通常起動までの呼出経路の照合が完了していないため、全件を保留とする。ファイルの変更や外部接続は行っていない。

## 変更Path

- なし

## 検証

- git show 84ab9b8:<対象ファイル>、git grep ... f25d5bc -- crates/awop-runner/src native: 固定版のソースを読み取り、一部の対応候補と呼出元を確認。全分岐の照合は未完了。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/journal/operation-journal-contract.ts:314 | 配布:crates/awop-runner/src/state/journal.rs:51 | 旧版はレコードの型・ライフサイクルを検証し、同:670で再生時のexecution/session/generationを検査する。配布版にも検証関数があるが、binding再生時のsessionの扱いと各不正入力の拒否結果を旧版と一対一で照合する証拠が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/journal/operation-journal-storage.ts:65 | 配布:crates/awop-runner/src/state/journal_document.rs:19 | 旧版はschemaVersion、各レコードとキーのoperationId一致を検証する。配布版に文書の読書きがあるが、旧データの読込、破損・欠損時の分類と書込み失敗時の副作用の比較が必要。
- 報告（未検証）: 3 | 保留 | 旧:src/journal/operation-journal.ts:337 | 配布:crates/awop-runner/src/state/journal.rs:442 | 旧版は受信・重複判定、intent/result記録と再生を提供する。配布版にもreceiveとrecord_resultがあり、state/mod.rs:37で生成されるが、副作用実行中の例外、UNKNOWN、通知未送信、binding再生の全分岐と通常起動からの経路の照合が必要。
- 報告（未検証）: 4 | 保留 | 旧:src/opaque-identifier.ts:1 | 配布:crates/awop-runner/src/state/journal.rs:51、crates/awop-runner/src/state/checkpoint.rs:561 | 旧版は空文字、長さ、空白・制御文字を拒否し、opaque値ではさらにスラッシュを拒否する。配布版の各識別子検証について文字種、長さの数え方、呼出元ごとの適用範囲の証拠が必要。
- 報告（未検証）: 5 | 保留 | 旧:src/recovery/checkpoint.ts:405 | 配布:crates/awop-runner/src/state/checkpoint.rs:701、crates/awop-runner/src/state/mod.rs:39 | 旧版はチェックサム付きcheckpointの生成・検証・保存と読取分類を行う。配布版にも同種の検証と保存があり起動状態読込に使われるが、旧形式の全フィールド、候補読取、破損・書込み失敗時の副作用の比較が必要。
- 報告（未検証）: 6 | 保留 | 旧:src/runtime/cli.ts:686 | 配布:crates/awop-runner/src/main.rs:283、crates/awop-runner/src/runtime/task_cli.rs:47 | 旧版はCLI引数の解析、登録・状態・タスクなどの実行と応答検証を行う。配布側に入口とタスク解析があるが、全コマンド、返却identity検証、失敗時の終了コードと副作用を対応付ける証拠が必要。
- 報告（未検証）: 7 | 保留 | 旧:src/runtime/health.ts:8 | 配布:crates/awop-runner/src/config.rs:108、crates/awop-runner/src/runtime/status.rs:42 | 旧版はControl Server URLを検証し、local-runnerのhealth reportを生成する。配布版にはURL設定と状態照会があるが、同じhealth reportを生成する実行経路または旧機能がライブラリ限定だったことを示す全呼出元の証拠が必要。
- 報告（未検証）: 8 | 保留 | 旧:src/runtime/main.ts:702 | 配布:crates/awop-runner/src/main.rs:283、crates/awop-runner/src/runtime.rs:1068 | 旧版はサービスのライフサイクル、shell、onboarding等を組み立てる。配布版にも入口とコマンド分配があるが、起動・再接続・終了・VM境界の各経路および失敗時のcleanupを個別に追う必要がある。
- 報告（未検証）: 9 | 保留 | 旧:src/runtime/runner-ai-agent-settings.ts:20 | 配布:crates/awop-runner/src/runtime/status.rs:186、crates/awop-runner/src/main.rs:572 | 旧版は所有者・権限・サイズ・形式を検査して保存設定を読み、既存の不正設定を上書きせず原子的に保存する。配布版にも設定読書きと起動時の読込があるが、権限・symlink・異常終了時の一時ファイル処理と環境変数へのfallbackを照合する必要がある。
- 報告（未検証）: 10 | 保留 | 旧:src/runtime/runner-cli-bridge.ts:48 | 配布:crates/awop-runner/src/runtime/status.rs:150、crates/awop-runner/src/runtime/status.rs:400 | 旧版はローカルsocketでCLI要求を中継し、接続失敗や結果不明時の扱いを分ける。配布版にもsocketクライアントとサーバーがあるが、所有者・権限、既存socket、サイズ制限、応答喪失時の再送防止および通常起動への接続を追う必要がある。
- 報告（未検証）: 11 | 保留 | 旧:src/runtime/runner-cli-chat.ts:113 | 配布:crates/awop-runner/src/runtime/conversation_cli.rs:129、crates/awop-runner/src/runtime.rs:1068 | 旧版は会話開始・継続と結果pollingでidentityを検査し、結果待ちを返す。配布版の会話処理はruntimeから呼ばれるが、開始結果喪失時、期限切れ、古いquestionと応答identityの全分岐を比較する必要がある。
- 報告（未検証）: 12 | 保留 | 旧:src/runtime/runner-local-control.ts:69 | 配布:crates/awop-runner/src/runtime/status.rs:246、crates/awop-runner/src/main.rs:476 | 旧版はhelp、サービスstart、AI providerのset/check/statusを提供する。配布版にはprovider操作の入口があるが、startとhelpを含む全コマンド、失敗時の終了コード、設定反映の挙動を照合する必要がある。
- 報告（未検証）: 13 | 保留 | 旧:src/runtime/runner-task-command-defaults.ts:81 | 配布:crates/awop-runner/src/runtime/task_cli.rs:47、crates/awop-runner/src/runtime/task_decision_cli.rs:36 | 旧版はreceive/resume/answerの引数補完、以前のexecutionと判断通知の選択・照合を行う。配布版の引数解析と判断処理について、通知更新、選択肢不一致、前回execution不在時の挙動を比較する必要がある。
- 報告（未検証）: 14 | 保留 | 旧:src/runtime/runner-task-interaction.ts:30 | 配布:crates/awop-runner/src/runtime/task_terminal.rs:124、crates/awop-runner/src/runtime/status.rs:46 | 旧版は判断依頼の対話回答と監視を行い、表示文字の制御文字を除去し、通知更新時に入力を中断する。配布版はstatus経由で対話・監視を呼ぶが、TTY終了、通知更新、入力中断、表示の安全性と回答送信失敗の分岐を比較する必要がある。
- 報告（未検証）: 15 | 保留 | 旧:src/runtime/runner-task-read-defaults.ts:21 | 配布:crates/awop-runner/src/runtime/task_cli.rs:47、crates/awop-runner/src/runtime.rs:1132 | 旧版はtask listのフラグを検証し、providerとbindingを補完する。配布版はruntimeからlistを呼ぶが、明示値優先、設定・binding不在、operation ID生成、読み取り失敗の各分岐を照合する必要がある。

## Follow-up

- 各保留項目の旧版と配布版の関数本体、失敗分岐、通常起動からの呼出元を固定SHAで追加照合し、必要に応じて機能単位の行に分けて判定する。
