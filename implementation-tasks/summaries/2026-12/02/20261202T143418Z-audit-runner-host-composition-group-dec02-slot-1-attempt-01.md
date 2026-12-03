# audit-runner-host-composition-group-dec02 実行Summary

- Task: audit-runner-host-composition-group-dec02
- Worker: slot-1
- Attempt: 88177321-3c4b-47cf-9361-73c59db3fa0d
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T14:34:18.399Z

## 実行結果

旧84ab9b8とRust f25d5bcを照合した。共通の未接続は、Rust通常起動でTask実行ホストが構成されず、受領要求前に処理が止まる点として1件にまとめられる。Workflowの個別処理や会話経路には別の到達点があるため、5ファイル全体をこの1件だけで欠落と判定することはできない。各責務の一部と保存済み試験の限界を確認したが、全責務・注入条件・結果の網羅的な対応は未完了。

## 変更Path

- なし

## 検証

- git rev-parse --verify 84ab9b8; git rev-parse --verify f25d5bc: 両コミットがローカルに存在することを確認。Gitは一時キャッシュを作成できない警告を出したが、読取りは成功した。
- git show / git grep および保存済みparity記録の読取り: 指定コミットの実装と既存記録を静的に照合。新たなテスト、AI CLI、外部接続は実行していない。

## Findings

- 報告（未検証）: 共通の到達停止点: Rust main.rs:606-625は明示的なtest-only VM設定から境界を作り、runtime.rs:666-703へ渡す。境界がなければ実行ホストなしで起動する。runtime.rs:1103-1140では通常のclaimにreceipt_readyなホストが必要で、なければunavailableを返す。保存済みfindings.md:15-17は、受領HTTP送信前に停止し、通常の命令取得・結果返送ループも動かないと記録する。旧main.ts:1142-1151はclaimを委譲し、受理後に記録へ進む。この停止点はWorkflow実行・その結果返送への到達を妨げるが、会話全体や個別モジュールの機能欠落を意味しない。
- 報告（未検証）: runner-owner-cli-composition.ts:69-70,96-126,137-163: 旧版はCODEXまたはCLAUDE_CODEと限定された設定を検査し、会話adapterの組立とWorkflow起動引数の準備を行う。通常構成の呼出元はremote-cancel-production-host.ts:930-958の設定済み会話、同:1268-1289からtask-workflow-host.ts:319に至るWorkflow、runner-local-control.ts:84,93の可用性確認。initial-analysis/semantic-supervisor.ts:118も準備関数を使う。旧テストの直接呼出元にはtests/unit/installed-conversation-cli-supervisor.test.ts:12などがある。Rustには会話adapterとWorkflow準備処理があるが、Workflowの通常実行接続は上記停止点で途切れる。保存済みrunner-workflow-command-handover.md:3-14の30条件は命令・結果ID・参照の一致を示す一方、AI CLIの起動や結果配送を証明しない。通常Claude会話については旧result本文の取出しとRustの検証に差があり、受理できない旧形式が記録されている（findings.md:22）。
- 報告（未検証）: task-workflow-host.ts:293-319,333-372: 旧版はOwner選択、Worktreeと内容の検査、要求ファイル作成、結果の読取りとIdentity結合を担当する。remote-cancel-production-host.ts:1268は注入されたtaskHost.workflowHostを優先し、なければ既定ホストを作る。Rust workflow/channel.rs:150とworkflow/dispatch.rs:151には対応する部分があり、保存済み30条件は準備まで一致する。ただしexecute_agent_in_worktreeの呼出し4か所は同dispatch.rs:628-645の試験内で、通常起動からの実行完走や返送は未証明。明示的VM fixtureを指定してもinstalled_vm_task.rs:178-183はworkflow付きpayloadを拒否し、同:357-359はworkflow_allowedをfalseとする。
- 報告（未検証）: task-workflow-results.ts:110-175,178-185: 旧版は操作IDから結果IDを作り、stage・trace・privacy・task identityを検査し、Workflow内部の失敗をCLI通知上のFAILEDへ写す。旧runner-task-ingress-durable.ts:149、cli-task-coordinator-state.ts:634、task-transport-http.ts:743から到達し、tests/unit/awop-04-13-runner-workflow.test.ts:23,205,226が直接参照する。Rust workflow/result.rs:94とworkflow/validation.rs:189には結果IDに関する処理があり、保存済み30条件で準備段階のIDは一致した。ただし通常経路では共通停止点より後のため、旧ファイル全体の検証・通知・配送が一致するとは判定できない。
- 報告（未検証）: runner-conversation-production-host.ts:135-200,270-346: 旧版はSession、Supervisor、transport、永続Journalを組み立て、登録・bindingを再確認して会話を実行する。remote-cancel-production-host.ts:930-958,1105-1144は注入Supervisorまたは設定済みprovider、供給transportまたはHTTP transport、供給Journalまたはファイルを選ぶ。tests/unit/awop-09-21-c3-runner-conversation-host.test.ts:19などが直接参照する。Rust runtime/installed_conversation.rs:69-88,361-385に通常会話の構成・取得・配送があるため、Taskホスト未接続とは分けて評価する。保存済みfindings.md:19,22は、再接続後の保存結果再送とClaude通常会話の出力取込みにそれぞれ差を記録する。全操作と注入条件の一致は未確認。
- 報告（未検証）: task-execution-contract.ts:126-154,482-545: 旧版はGuest終了・共有解放・保持資源の証拠、未開始DISABLED結果、開始済み結果、Queue結果のIdentityと安全な形への正規化を定義する。task-execution.ts:727がQueue結果の正規化を呼び、tests/unit/awop-04-13-runner-workflow.test.ts:5とtests/unit/awop-05-08-runner-boundary-composition.test.ts:25が参照する。保存済みremaining-sources-selected-old-cases.tsv:127にはprovider拒否時のDISABLED正規化の旧試験がある。Rust security/vm_boundary.rs:402に保持資源に関する対応が記録されるが、実資源解放や全結果形の同等性は未確定。grouped-source-reviews-dec02.tsv:12とrunner-route-wiring.md:33は、旧親CLI試験のSAFE_STOPが代替関数の結果であり実資源解放の証拠ではないと明示する。

## Follow-up

- 残る照合: 5ファイルそれぞれについて、旧通常構成・明示注入・個別テストの全到達元と、Rust側の結果形・拒否理由・保存済み試験行を追跡する。特にWorkflow結果受理後の通知、実行契約の停止・資源解放、および会話hostの操作別結果は部分照合に留まる。
- 参照したRunnerのパスと行番号は指定コミットの内容を指す。作業ツリーには既存の未コミット差分があるため、現行ファイルの同じ行番号とは一致しない場合がある。
