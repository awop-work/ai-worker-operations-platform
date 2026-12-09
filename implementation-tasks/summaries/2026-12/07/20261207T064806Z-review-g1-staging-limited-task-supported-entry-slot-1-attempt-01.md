# review-g1-staging-limited-task-supported-entry 実行Summary

- Task: review-g1-staging-limited-task-supported-entry
- Worker: slot-1
- Attempt: fd22760b-38f0-4f20-9fed-0476e71b2353
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-07T06:48:06.669Z

## 実行結果

指定資料の範囲では、通常起動の署名済みRust Runnerと現行Stagingで、Task受領・Lease照会・結果返送・取消し・再接続の5条件を連続実施できる正規経路は確認できない。AWOP-05-11は試験専用Transportを受け入れているが、通常Runnerの一般Task受領はRelease Gate未完了でDISABLEDのままである。サーバー側の現行実装と配布時点のソースは指定範囲外であり、配布構成全体の独立した照合は未完了。

## 変更Path

- なし

## 検証

- 指定された要件、Ticket、配布記録、Runnerソースを読み取り専用で照合: 実施。コード・試験の実行、外部接続、環境操作は行っていない。指定されたRunnerのsrc/runtime/runner-task-production-host.tsは存在しなかった。

## Findings

- 報告（未検証）: 【正式要件・Gate】spec/requirements/05-local-runner.md の8.2、8.4、8.6、8.7は、受領同意と接続・安全条件、Lease喪失時の停止、取消後の整理、再接続時の新Sessionと旧結果の拒否を要求する。spec/implementation-tasks/05-local-runner/tickets/AWOP-05-11-production-task-transport.md:4,89,95-101では、親Ticketは試験専用TransportとしてDONEだが、Task全体のResource境界を含むR11と一般提供用OS・権限条件は未成立で、通常RunnerはDISABLED、ReleaseはRELEASE_BLOCKERと明記されている。
- 報告（未検証）: 【現行ソース・入口】runner/crates/awop-runner/src/runtime/task_cli.rs:51-90,264-415にはtask list、receive、resume、retry-cancel-cleanupがあり、受領・再開は認証済みのTask claimと復旧状態の照合を行う。一方、CLIの受領が実行ホストやRelease Gateを成立させる証拠はない。実行用command laneはrunner/crates/awop-runner/src/runtime.rs:719-741,1440-1525でTaskHostと接続済みreceiptが揃った場合に構成され、installed_vm_task::prepareがHostを返さなければHostなしで起動する。同ファイル:688は明示選択したfixtureをTask受領停止のまま保持すると説明する。
- 報告（未検証）: 【現行ソース・5条件への作用】runner/crates/awop-runner/src/transport/task_claim.rs:21,100-239はHTTPS claim前後に登録、Credential、Session、restore generationを検証する。runner/crates/awop-runner/src/runtime/commands.rs:350-471,600-730,819-963では、受領準備とResource条件を確認し、Worktree準備前と起動前にLeaseを照会し、TaskまたはCancelを検証・dispatchして結果送信する。実行中は取消し用のclaim枠を残し、Session変更でlaneを閉じる。これらはコード上の経路であり、現行Stagingで5条件が成立した証拠ではない。
- 報告（未検証）: 【配布版記録】spec/docs/migrations/rust/compatibility-matrix.md:155-163は、StagingのRust Control Plane 80a6048と署名済みRunner 0.2.4でCLI会話の結果保存を確認した一方、一般TaskとLeaseは発生せず、5条件の実機受入は未確認とする。同文書:135-141とspec/implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-11/20261207T053245Z-coordinator-rust-runner-release-test-entry.md:12-30は、固定配信と固定コマンドの撤去、0.2.4の署名確認と試験専用入口の存在、許可済みの連続検証経路が未確保であることを記録する。配布物に入口が含まれることは、その入口の現行Staging適合や実行準備完了を意味しない。
- 報告（未検証）: 【既存の検証範囲】AWOP-05-11 Ticket:97-101は、旧署名済みRunner、専用試験設定、実TCP/TLSとRouteを使ったTransport GateでSession、Claim、Task ingress、Heartbeat、Result、停止、新Session再接続と拒否系を確認したと記録する。これは現行の署名済みRust RunnerとStagingでの5条件連続実機受入や、一般提供のRelease Gate成立とは別の証拠である。

## Follow-up

- 正式に受け入れ可能な限定Taskの実行境界と、通常のサーバー経路から対象Taskを用意・配送する構成を確定する。既存の試験専用入口を使う場合も、その適用条件と正式受入の可否を確認する。
- 現在の配布Control PlaneのTask作成・受領・Lease・取消し経路、配布Runnerの起動設定とTaskHost実装を、対象ファイルと固定配布記録を指定した追加の読み取り範囲で照合する。一般提供にはR11等のRelease Gateの正式受入が別途必要。
