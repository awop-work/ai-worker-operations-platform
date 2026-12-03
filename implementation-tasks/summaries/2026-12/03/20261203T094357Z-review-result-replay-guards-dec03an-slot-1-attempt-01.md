# review-result-replay-guards-dec03an 実行Summary

- Task: review-result-replay-guards-dec03an
- Worker: slot-1
- Attempt: fc49fab7-f074-4936-af03-6b0474a482e5
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T09:43:57.293Z

## 実行結果

指定された3ソースと旧26d9455・Rust 81a55d6の通常入口を照合した。既存測定では一部の一致と差が確定するが、期限・世代・再送の全条件について同等性は確定しない。

## 変更Path

- なし

## 検証

- ローカルGitの指定コミットと移植検証表の読取り: 実施。新たな試験や外部接続は行っていない。

## Findings

- 報告（未検証）: command-outbox-delivery.ts：再受領の状態・時刻条件は測定範囲で一致し、全体の差は未確定。旧はcommands/claim route→task-transport→command-outbox-repository→delivery、Rust通常入口はrunner_task_command_claim.rs:319。map-domain-comparisons.md:31の28条件は30秒境界を含め一致し、command-claim-scope.tsv:2-9は通常発行・Workflow発行の各Repository数で一致。残る最小試験は同一の通常命令について期限直前・ちょうど・直後に両HTTP入口を呼び、応答と保存状態を比較すること。
- 報告（未検証）: command-result-authorization.ts：条件付きの差は確定するが一般化は未確定。旧呼出元はdeliveryの候補認可およびcommand-result-repository、Rust通常入口はrunner_task_command_claim.rs:319とrunner_task_plain_result.rs:67。旧は現在Claim内の最新試行を選ぶ（旧command-result-authorization.ts:493-504）のに対し、Rustの通常結果SQLはTask全体の最新試行を選ぶ（runner_task_plain_result.rs:109-111）。workflow-result-replay-http.tsvの「以前のClaimに終了済みの試行99がある」行では旧204・Rust409、保存8項目は不変。最小の追加試験は通常の命令受領から現Claimと過去Claimを作り、過去Claimの高い試行番号を含む結果再送のHTTP応答とDB状態を比較すること。
- 報告（未検証）: execution-validity.ts：実行・接続世代の全体的な差は既存測定から未確定。旧の通常呼出元はcommand-result-authorization→execution-management経由のisExecutionResultAuthorizationStatus（旧execution-validity.ts:27-39）、Rust入口はrunner_task_command_claim.rs:319とrunner_task_plain_result.rs:67。workflow-result-after-reconnect.tsv:2-13ではセッション交代後の再送は両版409でDB不変、workflow-result-replay-http.tsvの「元命令の受領期限だけ超過」は両版204、「現在のリースだけ超過」は両版409。残る最小試験は通常入口で現行・旧Execution、旧Session、旧Restore Generationを各1項目ずつ差し替え、リース期限の直前・ちょうどを含め応答とDB状態を比較すること。

## Follow-up

- なし
