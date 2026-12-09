# review-g2-live-cli-receipt-fixture-connection 実行Summary

- Task: review-g2-live-cli-receipt-fixture-connection
- Worker: slot-1
- Attempt: e74e6fc9-e911-4450-a866-718a8fc438da
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T04:34:06.009Z

## 実行結果

正規CLI受領からExplore結果、Supervisor命令までの接続と既存試験との差を特定した。子Task作成の遅い段階で確実に失敗させるDB注入点は、指定された runner_workflow.rs が存在せず、その実装が読取範囲外のため確定できない。

## 変更Path

- なし

## 検証

- 指定された読取範囲のソース確認: 読み取りのみ。DB操作、外部接続、テスト実行、ファイル変更は行っていない。指定パス crates/awop-control-plane/src/runner_workflow.rs は存在しなかった。

## Findings

- 報告（未検証）: 観測: 正規受領は POST /api/runner/v1/tasks/claim。runner_session::routes() に RunnerSessionState を渡し、Bearer device credential と version、operationId、userId、projectId、taskId、runnerId、runnerBindingId、sessionId、client、commandKind=RUNNER_CLI_TASK_RECEIPT_REQUEST、action=RECEIVE を送る。既存の submit_test_receipt が具体例。成功時は ACCEPTED と executionId、同一要求の再送は DUPLICATE を返す。根拠: crates/awop-control-plane/src/runner_task_receipt.rs:36、:295、:435、:813。
- 報告（未検証）: 観測: 必須条件は current restore generation、owner と assignee が一致する利用可能 Runner、CONNECTED session、ACTIVE device credential と project runner binding、ACTIVE membership と TASK_RECEIVE、ACTIVE repository と ALLOWED repository-runner binding。対象は先頭の適格な QUEUED entry を持つ READY Explore Task、単一 task repository、base commit、CURRENT repository code graph、承認済み contract を参照する plan、現在の conflict clearance が必要。依存Task、未解決gate、slot、admission、waiting の条件も通る必要がある。後続結果の ACTIVE_WORKFLOW はさらに TASK_EXECUTE、最新の承認済みcontract、ACTIVE claim、未期限の HELD lease、現行executionと SENT または ACKNOWLEDGED command を要求する。根拠: runner_task_receipt.rs:173、:295、:371、および crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:46。
- 報告（未検証）: 観測: runner_task_receipt.rs:480 の RECEIPT_FIXTURE、:692 の AUTHORIZED_RECEIPT_FIXTURE、:728 の authorize_receipt_fixture と seed_receipt_conflict_clearance を起点にできる。fixture は scope と contract/repository digest を整え、approval、TASK_EXECUTE、impact map/node、task impact、session、binding、credential を追加する。受領成功では claim、lease、READ reservation、execution、START outbox、workflow command evidence が同一受領処理内で保存される。専用DBを要する既存試験は ignore 指定である。
- 報告（未検証）: 観測: START outbox の payload_digest は正規化済みCLI要求の固定順序の digest であり、safe_parameters は source、action、client、taskKind、runnerBindingId の受領メタデータで workflow を含まない。後続命令はこの受領メタデータから codex または claude を選び、repositoryId、taskKind、command、workflow の実行payloadを作る。Explore結果を受けると結果とevidenceを保存し、purpose=EXPLORE_REVIEW、sourceResultId と sourceCommand を含む SUPERVISION の OTHER 命令を追加し、元命令をACKする。operation_results.payload_digest は送信結果payloadのdigestではなく、受領済み命令の stored_digest。根拠: runner_task_receipt.rs:98、:329、:417、runner_workflow_explore_continuation.rs:184、:334、:398、:509、:559。
- 報告（未検証）: 観測: 旧ケース7は、受領要求digest、配信envelope payload digest、Explore worker command digest の3種類が異なること、結果行がSTARTのdigestを保持すること、Supervisorの子Task作成失敗前後のTask・Evidence・Result数・子Task数・状態履歴・工程履歴が同一であることを確認する。その後の成功、同一結果の再送、元の受領outboxと発行evidenceの不変性も確認する。旧fixtureはHTTP受領ではなく Prisma mutation を直接呼び、失敗は既存Task IDを子Task IDに指定して起こしている。根拠: tests/integration/awop-04-13-result-continuation.test.ts:103、:508。
- 報告（未検証）: 観測: Rustの受領試験は実DBのHTTP受領、重複、容量競合と部分書込み防止を確認する。browser_auth_http.rs:1400 と :5967 以降の後続試験は claim・execution・STARTおよびworkflow evidenceを手作業で用意し、Explore結果、Supervisor配信、無効入力、NO_ACTION完了と再送を確認するため、実受領からの連続性や子Task作成の遅い失敗を保証しない。配信と結果のHTTP例は POST /api/runner/v1/commands/claim と POST /api/runner/v1/messages、いずれもBearer認証である。
- 報告（未検証）: 提案: 受領fixtureから返された executionId と operationId で実際のSTART行と発行evidenceを取得し、commands/claim で得たEXPLOREのtraceとinputを使って messages に有効な結果を送る。次のclaimでEXPLORE_REVIEWを検証し、実DBで子Task INSERT時に確実に失敗する条件を用意して同じSupervisor結果を送る。失敗前後でTask、execution、claim、lease、reservation、STARTとSupervisor outboxの内容・状態、結果、evidence、子Task、状態・工程履歴を比較する。障害を除いた後の同一入力の成功と再送、3種類のdigestおよび元START/evidenceの不変性を確認する。失敗注入は入力検証で早期拒否された場合と区別し、子Task書込み到達を示す根拠を必要とする。
- 報告（未検証）: 未確認: 指定された runner_workflow.rs が存在しないため、受領後の広告payload生成、子Task INSERTの順序と利用可能なDB制約、遅い失敗がトランザクション内で発生すること、実際のHTTP応答コードを独立に確認できていない。inner Explore digestのRust側の計算入口も指定範囲からは確定できない。現時点ではDB failure injection の具体的な制約名や衝突IDを断定できない。

## Follow-up

- runner_workflow.rs の現行の対応パスと、子Task作成・命令配信・Explore digest 実装を読取範囲に追加してほしい。これにより、実DBで後段に到達する失敗注入点と正確なdigest計算方法を確定できる。
