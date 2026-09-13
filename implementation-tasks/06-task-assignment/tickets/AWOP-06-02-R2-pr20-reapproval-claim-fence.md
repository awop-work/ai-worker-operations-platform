# AWOP-06-02-R2: PR #20 再承認と受領の直列化境界

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（レビュー追補。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up
- 対応要件：[03 RequestとContract](../../../requirements/03-request-contract.md) §6.5、[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) §9.1、[07 競合とGate](../../../requirements/07-conflict-and-gates.md) §10.7
- 対応AC：AWOP-06-02のAC-03〜AC-05、AWOP-03-08の再承認中Taskライフサイクル境界
- 親チケット：AWOP-06-02
- 関連Ticket：AWOP-03-08、AWOP-06-02-C0、AWOP-06-02-C1、AWOP-06-02-C2、AWOP-06-03
- 対象PR：awop-control-plane #20
- 修正開始時Head：`98b22b3eb47cf4ca1cecff4adecb8df2918a2ddf`
- 依存：AWOP-06-02-C0、AWOP-06-02-C1、AWOP-06-02-C2、AWOP-03-08

## 目的

PR #20の再レビューで確認された、再承認Requestの状態更新と旧Contract Versionを参照するTask受領が競合したときの失効境界を、要件どおりサーバー側で閉じる。再承認中の旧Taskが旧Versionのまま`IN_PROGRESS`へ遷移し、WAITING通知もない状態を許さない。

## レビュー指摘と仕様突合

- 要件03 §6.5は、実行中Taskが再承認を要する変更に遭遇した場合は`WAITING`とし、再承認後の再開はTask Plan再確認後に新しいExecutionで行うことを定める。
- 要件06 §9.1は、受領時にAssignee、Permission、Queue、Conflict、Runner、Binding、CapacityをTransaction内で再確認する。旧Plan／旧ContractのままClaimを確定する経路はこの受領境界を満たさない。
- 要件07 §10.7は、Claim／Queue／Reservation等を適用時に再照合し、古い判断で二重Claimや順序逆転を起こさないことを定める。
- AWOP-03-08はTask停止、新Execution、Task Plan再評価をWrite Scope外としているため、旧Contractを受け入れないClaim側の修正と、Project単位の直列化を本Follow-upへ分離する。

## Write Scope

- `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts`
- `src/control-server/request/reapproval.ts`
- `tests/unit/awop-06-02-C1-command-outbox-transaction.test.ts`
- `tests/integration/awop-02-07-project-scope.test.ts`
- `tests/integration/awop-06-02-claim-reservation-transaction.test.ts`
- `tests/integration/awop-06-02-C1-command-outbox-transaction.test.ts`
- `tests/integration/awop-06-02-C2-claim-failure-recovery.test.ts`
- `tests/integration/awop-06-03-overlap-fault-concurrency.test.ts`
- `tests/integration/awop-06-03-same-task-concurrency.test.ts`
- `tests/integration/awop-06-04-child-task-receipt-transaction.test.ts`
- `tests/integration/awop-09-02-C0-durable-command-outbox.test.ts`

Taskを直接`WAITING`へ変更する処理、新しいExecution／Task Planの生成、Runner、Map、Conflict Decision生成、Human Gate、UI、Protocol、Prisma Schema／Migration、既存のAWOP-03-08 Ticket、README、`EXECUTION_ORDER.md`は変更しない。既存DB Fixtureへ追加するApproval行は、現行のimmutable Contract Version／Requester approval参照を再現するためのTestデータだけである。

## 対象

- [x] Claim TransactionがTask、Task Plan、Request、current approved Contract Versionをサーバー側で再照合する
- [x] Requestが`AWAITING_REQUESTER_APPROVAL`の場合、Claim／Lease／Reservation／Execution／outboxを作成せず拒否する
- [x] Task Planが最新Requester-approved Versionを指さない場合、旧VersionのClaimを拒否する
- [x] Reapproval TransactionとClaim Transactionが同じProject行ロックを取得し、旧Taskの受領と再承認の順序を一つに直列化する
- [x] 再承認先行のDB競合回帰で、旧Task／Queueと受領Recordが不変のままになることを確認する

## 受け入れ条件

- [x] Requestが承認済みで、Task Planの承認Versionが同じContract Rootの最新Requester-approved Versionであるときだけ、既存のEligibility再確認後に受領を進める
- [x] 再承認先行ではClaimが安定した`CLAIM_RESERVATION_INELIGIBLE`で終了し、Claim、Lease、Reservation、Execution、Command outbox、Task／Queue更新を残さない
- [x] Claim先行ではProject lock取得後の再承認側がactive Taskを列挙し、旧Execution再利用なしのWAITING通知経路へ引き渡せる直列化を維持する
- [x] 既存の受領、Replay、Reservation、Project scope、Runner bindingのAcceptanceを後退させない
- [x] 変更は本TicketのWrite Scopeに限定され、Schema／MigrationやAWOP-03-08の対象外責務を追加しない

## 検証

- [x] 変更Sourceと追加Unit TestのTypecheck／ESLint
- [x] C0／C1／C2受領DB Integration、Project scope、same-task／overlap concurrency、durable outbox Integration
- [x] 再承認先行のDB競合回帰と、既存AWOP-03-08再承認Integration
- [x] `git diff --check`
- [x] 最終Headに対するPR #20 CI（Lint、Typecheck、Unit Test、Build）

## Coordinator Review

PR #20の最新レビューを要件03 §6.5、06 §9.1、07 §10.7、AWOP-03-08のWrite Scopeへ照合した。Task停止／WAITING生成そのものはAWOP-03-08の対象外であるため、受領側のcurrent Contract fenceと再承認側のProject lockを本Ticketへ分離した。実装と局所Validation、PR CIが揃うまで親Ticketの最終受入は保留する。

2026-09-13、PR #20 Head `e5e526e9595012e74625a4ffd0ae19a33d5e00d5`の実差分を確認した。ClaimのRequest／Task Plan／最新Requester-approved Version再照合、再承認側のProject lock、再承認先行の副作用なし拒否、既存FixtureのApproval整合を確認した。対象Typecheck／ESLint、compiled対象Test、Prisma schema validation、`git diff --check`が成功し、PR #20 CI run `34786882418`の通常チェックと全必須DB Gateが成功したため、本Follow-upと親Ticketを`DONE`へ受入する。
