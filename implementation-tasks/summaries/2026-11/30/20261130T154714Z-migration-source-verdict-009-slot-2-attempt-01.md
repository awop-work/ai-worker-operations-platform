# migration-source-verdict-009 実行Summary

- Task: migration-source-verdict-009
- Worker: slot-2
- Attempt: 7d62bf44-5d00-47b4-ae7d-015f888a6c75
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T15:47:14.366Z

## 実行結果

固定版 84ab9b8 と f25d5bc をソース比較し、15ファイルすべての主要な対応候補を確認した。ただし、失敗時の副作用、全分岐、通常起動からの呼出経路の照合は完了していないため、全体の移植完了は判定できない。

## 変更Path

- なし

## 検証

- git cat-file、git ls-tree、git show、git grep（84ab9b8、f25d5bc）: 固定版のソースを読み取り比較。テストや製品コードは実行していない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/runtime/cli-adapters/approved-plan-context.ts:27 | 配布:crates/awop-runner/src/conversation/planning.rs:92、crates/awop-runner/src/cli_adapters/mod.rs:197 | 承認者、契約識別子・digest、提案のgoal・evidenceを検証する対応処理と呼出がある。旧出力解析の全エラー分岐と配布側の結果処理の等価性は未照合であり、両版の拒否時の結果を比較する必要がある。
- 報告（未検証）: 2 | 保留 | 旧:src/runtime/cli-adapters/claude-code-cli-adapter.ts:6 | 配布:crates/awop-runner/src/cli_adapters/claude.rs:3、crates/awop-runner/src/cli_adapters/mod.rs:386 | 旧ファクトリは共通アダプタへCLAUDE_CODEを渡し、配布側にもClaude用引数・出力処理がある。起動引数、認証、失敗時停止の全分岐を旧共通実装と照合する必要がある。
- 報告（未検証）: 3 | 保留 | 旧:src/runtime/cli-adapters/cli-adapter-contract.ts:7、123 | 配布:crates/awop-runner/src/cli_adapters/mod.rs:15、53、132 | 旧契約はprovider、availability、inspect、start、respond、stopとエラーを定義し、配布側はconversationの権限・結果型と実行関数を持つ。公開操作とエラー意味の対応を一覧化する必要がある。
- 報告（未検証）: 4 | 保留 | 旧:src/runtime/cli-adapters/cli-availability-report.ts:274、298 | 配布:crates/awop-runner/src/cli_adapters/availability.rs:58、crates/awop-runner/src/runtime/status.rs:252 | 旧版は両CLIの可用性を検査してセッションに結び付け報告し、配布側には認証・インストール検査とstatusからの呼出がある。報告送信、重複抑止、セッション変更中の破棄の実行経路を確認する必要がある。
- 報告（未検証）: 5 | 保留 | 旧:src/runtime/cli-adapters/codex-cli-adapter.ts:6 | 配布:crates/awop-runner/src/cli_adapters/codex.rs:3、crates/awop-runner/src/cli_adapters/mod.rs:386 | 旧ファクトリは共通アダプタへCODEXを渡し、配布側にもCodex用引数・出力処理がある。各起動モード、出力不正、停止時の副作用を旧共通実装と照合する必要がある。
- 報告（未検証）: 6 | 保留 | 旧:src/runtime/cli-adapters/conversation-path-boundary.ts:71、80、137 | 配布:crates/awop-runner/src/conversation/data_policy.rs:234、319、373 | 旧版は承認goal、Map参照、実体パスとsymlinkの境界を検査し、配布側にも参照抽出、実体パス、Mapおよびgoalの検査がある。欠落の有無を判定するには日本語引用、URL、存在しないパス、dangling symlinkの各分岐と呼出元を照合する必要がある。
- 報告（未検証）: 7 | 保留 | 旧:src/runtime/cli-adapters/index.ts:15、22 | 配布:crates/awop-runner/src/cli_adapters/mod.rs:531、crates/awop-runner/src/workflow/dispatch.rs:123 | 旧版は二つのproviderを選択し未知値を拒否するファクトリと再exportを提供する。配布側にもprovider別workflow準備があるが、conversation側の選択・未知値拒否と通常起動までの全経路は未照合。
- 報告（未検証）: 8 | 保留 | 旧:src/runtime/cli-adapters/local-cli-adapter.ts:510、928 | 配布:crates/awop-runner/src/cli_adapters/mod.rs:132、386、531、crates/awop-runner/src/cli_adapters/process_io.rs:154 | 旧版のCLI実行・出力解析・停止・workflow準備に対し、配布側にもconversationと制限付きprocess実行がある。timeout、abort、出力超過、子process停止未確認時の副作用を個別に照合する必要がある。
- 報告（未検証）: 9 | 保留 | 旧:src/runtime/cli-adapters/request-context-workspace.ts:35、55、90 | 配布:crates/awop-runner/src/conversation/intake.rs:22、57、crates/awop-runner/src/conversation/host.rs:433 | 旧版は検証済みMapを一時workspaceに分割し、失敗時に削除する。配布側もworkspace作成とDrop時の削除を実装し、hostから呼ぶ。配布側はhost.rs:470で条件付きretainも行うため、停止未確認時を含む保持・削除条件の照合が必要。
- 報告（未検証）: 10 | 保留 | 旧:src/runtime/cli-adapters/runner-owner-cli-composition.ts:96、137、155 | 配布:crates/awop-runner/src/conversation/host.rs:450、crates/awop-runner/src/workflow/dispatch.rs:123 | 旧版はOwnerのprovider・許可されたoptionsを検証し、binding由来rootでconversationとworkflowを構成する。配布側の構成候補はあるが、optionsの拒否、root所有権、Owner選択から両実行経路への接続を確認する必要がある。
- 報告（未検証）: 11 | 保留 | 旧:src/runtime/cli-adapters/task-workflow-prompt.ts:5 | 配布:crates/awop-runner/src/workflow/dispatch.rs:232、237 | stage、結果ID、機密情報、IMPACT_REVIEWを含む旧promptに対する配布promptがある。ただしexecute_agent_in_worktreeの呼出は同ファイル内のテスト以外に今回の探索では確認できず、通常起動との接続と結果ID指示の差を確認する必要がある。
- 報告（未検証）: 12 | 保留 | 旧:src/runtime/cli-task-coordinator-lock.ts:8、27、41 | 配布:crates/awop-runner/src/state/cli_task_lock.rs:62、103、111、crates/awop-runner/src/state/cli_task.rs:207 | 両版は同名SQLite sidecarのBEGIN IMMEDIATEで排他し終了時に解放する。旧版は最大10秒待つが、配布GateはBusyを返すため、呼出側の再試行と失敗時の状態変更有無を確認する必要がある。
- 報告（未検証）: 13 | 保留 | 旧:src/runtime/cli-task-coordinator-state.ts:79、244、320 | 配布:crates/awop-runner/src/state/cli_task.rs:94、207、329 | 旧版はclaim、session、waiting、通知を永続化しworker eventの送信・再送を扱う。配布側は旧形式のclaim・session・waitingを読み、文書置換とwatch projectionを持つ。通知台帳、送信失敗後の再送と旧データの全フィールド保持を照合する必要がある。
- 報告（未検証）: 14 | 保留 | 旧:src/runtime/cli-task-coordinator.ts:227、438、538 | 配布:crates/awop-runner/src/workflow/coordinator.rs:51、70、crates/awop-runner/src/runtime/task_decision_cli.rs:13 | 旧版はclaimと通知の照合、replay、session再照合、停止、判断回答、manual finalizerを統合する。配布側に停止後waitingと判断回答があり、後者はCLIから呼ばれるが、通知再送・停止失敗・session変更・finalizerの全経路は未照合。stop_then_waitの通常呼出元も確認が必要。
- 報告（未検証）: 15 | 保留 | 旧:src/runtime/cli-task-transport.ts:38、125、293 | 配布:crates/awop-runner/src/transport/cli_task_read.rs:29、144、crates/awop-runner/src/runtime/task_cli.rs:206、245、crates/awop-runner/src/runtime/task_decision_cli.rs:13 | 旧版はclaim・read・decision answerのHTTPとセッション、credential、失敗分類を扱う。配布側にread・claimのtransportとCLI呼出、decision処理候補がある。応答のidentity検証、送信成否不明、stale sessionおよびcredential失敗の各分岐を照合する必要がある。

## Follow-up

- 各保留項目について、旧版の全責務と重要な失敗時副作用を読み、配布側の具体的な実装および通常起動からの呼出元まで追跡する。特にworkflowの実行接続、通知再送、旧データの保持、停止未確認時のcleanupを優先する。
