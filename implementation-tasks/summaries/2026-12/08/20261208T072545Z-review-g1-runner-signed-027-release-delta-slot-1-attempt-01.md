# review-g1-runner-signed-027-release-delta 実行Summary

- Task: review-g1-runner-signed-027-release-delta
- Worker: slot-1
- Attempt: 6abf6109-8228-48b8-988d-60d31317f874
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-08T07:25:45.606Z

## 実行結果

指定された各経路について、配布元 ac3e22e8 と現行ローカルを照合した。CLI利用可否の通知は初期解析を開始待ちにする実害があり、現行ローカルに修正がある一方、配布元には送信経路がない。受領・再開、判断待ち、Worktree、通常Checkpoint、Finalizer復旧、保存済み解析結果の再送については、今回確認した範囲で配布元に再実装が必要な抜けは確認しなかった。署名済みRunnerと現行Stagingを結ぶ通し実測は別途残る。

## 変更Path

- なし

## 検証

- git diff ac3e22e8 -- crates/awop-runner/src/runtime.rs crates/awop-runner/src/transport/message.rs および対象経路のソース比較: 読み取り照合済み。未追跡として表示される対象ファイルも配布元のGitオブジェクトと実ファイルを比較した。テスト再実行は契約により行っていない。
- docs/migrations/rust/compatibility-matrix.md と 2026-12-08 の対象実行記録の照合: 既存の局所試験と配布元に関する結論を再利用した。署名済み配布物による新たな実測は行っていない。

## Findings

- 報告（未検証）: 【配布されていない修正】CLI利用可否Report：互換性台帳 docs/migrations/rust/compatibility-matrix.md:261 は、旧TypeScript版の通常起動・再接続時の通知が配布済みRust版で見つからず、Stagingの初期解析予約が現在セッションのReportを待っていたと記録する。ac3e22e8 の runtime.rs と transport/message.rs に現行の送信処理はなく、現行ローカルの crates/awop-runner/src/runtime.rs:1264、runtime/cli_availability.rs、transport/message.rs:1185 に現在セッションへの送信、失敗時再送、確認結果の投影が追加されている。既存の Reporter と stale session の試験も同ファイルにある。実際の影響は初期解析が利用可否通知待ちで開始できないこと。修正先はこれらRunnerの通知・確認経路であり、現行差分を含む署名済み配布物での確認は未実施。
- 報告（未検証）: 【CLIの通常受領・再開】crates/awop-runner/src/runtime.rs:1171 から task_cli::claim に入り、task_cli.rs:264 で RECEIVE／RESUME、同:358で復旧対象の照合、同:424で新Execution応答の検証を行う。既存の cli_task_claim_composes_receive_resume_replay_and_rejection は旧Execution拒否と新Execution受理を検査する（同:655）。対象ファイルは配布元と現行で差分がない。
- 報告（未検証）: 【判断待ち】runtime.rs:1329 は保存済み待機の通知を送信し、task_waiting_delivery.rs:240 は現在セッションでの送信と確認を扱う。同:284 の試験は同一通知の再送と現在のACKだけを記録することを検査する。明示回答は task_decision_cli.rs:340、再送識別子と二重送信防止の試験は同:425、:489。関連ソースは配布元にも存在し、待機配送ファイルの実内容は現行と一致した。
- 報告（未検証）: 【Worktree】runtime/worktree_host.rs:144 は承認と権限を照合し、同:485 の試験は承認済みWorktreeの発行と期限切れLeaseの拒否を検査する。既存記録 implementation-tasks/summaries/2026-12/08/20261208T033257Z-coordinator-g1-transport-evidence.md は保存済み同意、root、remote、基準Branchの不一致拒否の局所証拠を整理している。配布元に該当実装がある。
- 報告（未検証）: 【通常Checkpoint】runtime/lease_checkpoint.rs:255 の保存経路と runtime/lease_checkpoint/normal.rs:116 の再送経路が配布元にある。normal.rs:591 の試験は自然終了時にHostと終端結果を必要とすることを検査する。前記の実行記録は停止確認、再送、旧Execution拒否、新Executionでの同じWorktree再取得の局所試験を参照する。normal.rs の実内容は現行と配布元で一致した。
- 報告（未検証）: 【Finalizer復旧】runtime.rs:294 でCheckpointを照合し、同:1520 でTaskHostのない通常起動でも復旧処理を開始する。runtime/recovery_session.rs:218 は旧Finalizerの観測を扱い、installed_finalizer/ownership.rs:401 は既存の検証済みWorktreeだけを開く試験を持つ。ownership.rs の実内容は配布元と一致する。台帳:237–247 と 20261208T023941Z-coordinator-g1-g2-current-evidence.md は、完了済みCommit・Pushを繰り返さず証拠を再送する局所HTTPS・隔離DBの既存結果を記録する。以前の『通常起動で照合しない』差分を0.2.7に残る欠陥として再計上しない。
- 報告（未検証）: 【初期解析の保存結果再送】runtime.rs:1240 から initial_analysis::run に入り、initial_analysis.rs:253–342 で現行セッションを確認して受領・結果配送する。同:644、:655、:670 の既存試験は保存済みDraft、提案、完了済み結果の再送を対象とする。initial_analysis.rs は配布元と差分がなく、未追跡表示の analysis/initial_impact.rs も配布元と実内容が一致する。互換性台帳:267–271 は0.2.7での静的Draft保存とCIの再送証拠を記録する。
- 報告（未検証）: 【未解決の証拠】compatibility-matrix.md:273 と既存記録は、署名済み0.2.7と現行Stagingを結んだ試験専用Transportの受領から再接続までの通し実測を未確認としている。局所試験の存在や過去の成功をその実測の代わりにはできない。FinalizerのStaging実機通し、通常起動の一般Task、実行中Codexの切断停止、および初期解析の再試行ボタンは指定どおり第2フェーズ。

## Follow-up

- CLI利用可否通知の現行ローカル修正を取り込んだ配布物について、許可された別作業で署名・配布と現在セッションへの通知、初期解析予約の受領を確認する。
- G1の残証拠として、署名済みRunnerと現行Stagingを用いる試験専用Transportの受領・Lease照会・結果返送・取消し・再接続の通し確認を、必要な許可と試験対象を得て実施する。
