# g1-waiting-notice-authorization-review 実行Summary

- Task: g1-waiting-notice-authorization-review
- Worker: slot-1
- Attempt: 44af10a1-09dd-4dbe-9461-5ad141e471a8
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T11:52:00.319Z

## 実行結果

保存済みWAITINGの再送は、通常のTask受領とは別の限定入口として実装できる。ただし、TaskHostなしの通常サービスで現在のExecutionと停止完了を独立に証明できる接続は、指定範囲の既存コードからは確認できなかった。証拠がそろわない場合は送信を拒否する必要がある。

## 変更Path

- なし

## 検証

- 指定された要件、ADR、RunnerおよびControl Planeのソースを読み取り照合: 実施。製品コードの変更、テスト実行、外部接続は行っていない。

## Findings

- 報告（未検証）: 観測: crates/awop-runner/src/runtime.rs:416 のMessagePort::authorize_credentialはoperation指定時にTaskHost::receipt_readyを要求し、同:438のauthorize_scopeもTaskHost::permit_scopeを要求する。TaskHostがない場合は両方とも拒否される。これらを緩めると通常受領にも影響するため、再送専用の認可経路を設ける必要がある。
- 報告（未検証）: 観測: crates/awop-runner/src/state/cli_task.rs:95のparseはclaimのoperationId、userId、projectId、taskId、executionId、runnerId、runnerBindingId、sessionId、client、sessionのrestoreGeneration、repositoryId、waitingのtaskId・executionId・reason・notificationIdを読む。同:233のcurrent_forはWAITING自体を拒否し、matches_ownerも独立したCurrentOwnerが必要で、repositoryId欠落を許容する。したがって既存のcurrent_forや保存文書単独は再送認可にならない。
- 報告（未検証）: 観測: src/runtime/cli-task-coordinator-state.ts:436-519の旧版はclaim、session、repositoryId、waitingと、該当notificationの任意のworkflowSourceを使う。sourceがあればclaim・session・repositoryとの一致を確認し、source.trace.operationId、なければclaim.operationIdを使う。eventIdはsourceOperationId、executionId、reasonと、sourceがある場合のnotificationIdから決定的に生成し、waitingEventDeliveredで送達済みを記録する。これらは元の再送対象と重複排除の証拠であり、現在の権限や停止完了の証明ではない。
- 報告（未検証）: 観測: crates/awop-runner/src/identity/repository_binding.rs:355のlist_receipt_setup_bindingsは永続的な同意と対応bindingを厳格に列挙する。runtime/installed_vm_task.rs:111のbindingはproject、repository、runner、登録ownerを照合し、一意の同意済みbindingを要求する。これはTaskHostなしでローカルRepository許可を照合する既存材料だが、Control Plane側の現在のMembershipや権限の代わりにはならない。
- 報告（未検証）: 観測: workflow/coordinator.rs:51のstop_then_waitは現在性を確認し、SafeStopを観測した後にwaitingとnotificationを保存し、再確認して送信する。旧版のwaiting字段には停止観測そのものが保存されない。runtime/lease_checkpoint.rs:258のstop_confirmedとrecovery/local.rs:171のstoppedは対応するcheckpointと停止証拠を照合する既存入口だが、すべての旧版WAITINGにその証拠が存在することは確認できない。欠落、対象不一致、停止未確認では再送を認めない。
- 報告（未検証）: 観測: Control Planeのrunner_task_liveness.rs:138-175は接続済みRunner・session・generation、device credentialとpayload digestを検証する。同:376のauthorize_scopeは現在のTask、Execution、active claim、Runner binding、許可済みRepository binding、active Membership、TASK_EXECUTE権限およびleaseを照合する。新規WAITINGはIN_PROGRESSとSTARTINGまたはRUNNINGからのみ受理され、すでにWAITINGの場合はrunner_task_events.rs:127-150の既存イベントとの一致が必要である。
- 報告（未検証）: 観測: runner_task_events.rs:196のsave_notificationはUSER_DECISION_REQUIREDでpayload.notificationが型付きなら通知を検証し、owner、runner、session、runnerBindingIdおよびenvelopeのprojectId・taskId・executionId・operationIdとの一致を要求して回答待ちを保存する。旧版のpayloadはeventKindとwaitingReasonだけで、状態遷移は受理され得るが、型付き通知の保存による回答待ち作成は行われない。通知を追加するとpayload digestが旧版と変わるため、既存イベントの再送に安易に追加できない。source由来operationIdと通知のoperationIdが異なる場合も型付き通知は拒否される。
- 報告（未検証）: 提案: transport/message.rsのMessages::current、authorize、scope、send_heartbeatの検証・直前再確認・送信・配送不明の扱いを参考に、保存済みWAITING専用の送信メソッドとMessagePort側の専用検証を追加する。登録owner・現在session／generation・lifecycle、厳格な一意のRepository同意、独立した現Execution証拠、対象に結び付いた停止証拠、保存通知／workflowSourceの相関を確認し、保存文書を送信直前とACK記録前に再確認する。通常のauthorize_credential、authorize_scope、受領・実行Gateは変更しない。
- 報告（未検証）: 提案: ワイヤはversion、sessionId、kind=event、repositoryIdと、schemaVersion、operationId、eventId、projectId、taskId、executionId、runnerId、restoreGeneration、payloadDigest、payloadを持つenvelopeを使う。既存イベントへの再送は元のeventId・operationId・payload・digestを保持し、配送不明時に新しい識別子を発行しない。現行の型付き決定通知が必要な新規送信は、通知とenvelopeのoperationIdを含む全相関を確認した場合に限り、別途そのペイロードを確定する。
- 報告（未検証）: 提案: 最小検証は、TaskHostなしで独立証拠がすべて一致した保存WAITINGだけが送られる例、owner・登録・同意・Execution・session・generation・停止証拠の欠落または不一致で送信されない例、通常受領が引き続き拒否される例、配送不明後の同一ID・同一digest再送と変更済み状態の拒否、型付き通知の相関とControl Plane受理・重複・競合を確認する例とする。

## Follow-up

- 通常サービスで独立した現在Executionの証拠と、そのExecutionに対応する停止証拠を取得できるかを、許可された追加Scopeで確認する。取得できない旧版状態は再送対象にしない。
- 旧版の通知なしpayloadを既に受理したイベントと、現行の型付き決定通知による回答待ち作成をどう両立するか、正式要件と既存イベントの移行条件を確認する。
