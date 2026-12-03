# AWOP-06-03-R8: PR #91 Task Group child Replay／Eligibility error race

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（PRレビュー追補。親Ticketの標準工数へ二重計上しない）
- 種別：PR #91 Review Follow-up
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) §9.1〜9.3、[09 Interfaceと成果物](../../../requirements/09-interface-and-artifacts.md) §15.1
- 対応AC：AWOP-06-03のAC-03／AC-04、同一operation replay、Task Group child receipt rejection contract
- 親チケット：AWOP-06-03
- 対象PR：#91
- 依存：AWOP-06-03-R5、AWOP-06-03-R6、AWOP-06-03-R7、PR #91 head `a02e931c4b149c359221965e3639396d64575849`

## Group実行Context

- Canonical Group：`AWOP-06-03`
- Integration target：`main`
- Base SHA：`a02e931c4b149c359221965e3639396d64575849`
- Group Branch：`coordination/awop-06-03`
- Group Worktree：`/private/tmp/awop-06-03-group`
- Branch owner：Coordinator
- PR：[#91](https://github.com/ka-akehi/ai-worker-operations-platform/pull/91)

## 仕様・指摘の確認

要件9.1は受領時点でAssignee、Membership、Role／Permission、依存、Conflict、Queue、Runner Binding／Availabilityを再確認することを要求する。要件15.1は同一operation IDかつ同一Execution内容の再送を保存済み結果へ収束させ、commit／応答喪失時に盲目的な再実行をしないことを要求する。

PR #91の最新レビューでは、同一operationのretryがroot replay preflightで`ABSENT`となった後、Task Groupの`readEligibility()`自身が`CLAIM_RESERVATION_INELIGIBLE`を送出すると、現在の実装がReplay再照合へ到達せず拒否する競合が指摘された。これは上記仕様とR5／R6／R7で確定したContractに反するため、修正する。

## 目的

`ABSENT` preflightの同一Transaction内でEligibility readerと`assertEligibility`の両方を`INELIGIBLE` recovery boundaryへ含める。readerがTask Group childの`ChildTaskReceiptEligibilityError`を送出しても、同じoperationの永続Replayが存在すれば保存済みReceiptを返し、副作用を追加作成しない。Replayがなければ元のreader errorをそのまま再送し、理由と現在Assigneeを維持する。

## Write Scope

- `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts`
- `tests/unit/awop-06-03-claim-reservation-faults.test.ts`
- `tests/integration/awop-06-04-child-task-receipt-transaction.test.ts`
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-03-R8/`（本Ticket担当Workerが作成するSummaryのみ）

`requirements/`、Schema／Migration SQL、公開API、UI、package設定、既存Summary、親Ticket、README、`EXECUTION_ORDER.md`、`main`は変更しない。Ticket／進捗文書の同期はCoordinatorが行う。

## 対象

- [x] `ABSENT` preflightで`readEligibility()`または`assertEligibility()`が`CLAIM_RESERVATION_INELIGIBLE`を送出した場合、同一TransactionのReplayを再照合する
- [x] Replayが見つかった場合、同一operationの保存済みReceiptを返し、Claim／Lease／Reservation／Execution／Command outboxを重複作成しない
- [x] Replayがない場合、readerが作成した元の`ChildTaskReceiptEligibilityError`を再送し、拒否理由と現在Assigneeを失わない
- [x] DB Barrierで、child retryのpreflight `ABSENT` → Aの同一operation child commit → Bのchild reader `INELIGIBLE`を再現し、BがAと同じReceiptへ収束する
- [x] 同一operationでpayloadが異なるretryは`REPLAY_CONFLICT`として拒否し、副作用を追加作成しない

## 受け入れ条件

- [x] `readEligibility()`自身の`CLAIM_RESERVATION_INELIGIBLE`をReplay recovery対象として扱う
- [x] 同一operation concurrent child retryが同じReceiptへ収束し、副作用セットが一つだけになる
- [x] 同一operation・異なるpayloadが`REPLAY_CONFLICT`になり、既存Receiptを変更しない
- [x] Replay不在時のTask Group拒否結果が既存のreasons／current Assignee provenanceを維持する
- [x] 既存のsingle-Task、Task Group、Replay、transaction rollback挙動を壊さない

## 検証

- [x] 対象Unit Test：readerが送出する`INELIGIBLE`のReplay recovery、Replay conflict、元エラー保持
- [x] `RUN_DATABASE_INTEGRATION=1` のTask Group DB Integration：同一operation child retry Barrier、Receipt／副作用件数、異なるpayload conflict
- [x] 変更対象のTypecheck／ESLint
- [x] `git diff --check`
- [ ] Repository-wide Lint／Typecheck／Unit Test／BuildはPR #91変更後CIへ委譲する

## 未確認事項

- PR #91変更後HeadのRepository-wide CIは本Follow-upの受入後にCoordinatorが再確認する。

## Coordinator受入Evidence（2026-09-08）

- Worker `worker-1 / attempt-02` のcompleted Reportを収集し、変更PathがWrite Scope内であること、attempt-01のHost環境停止は再試行可能な実行条件であることを確認した。
- `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts`で、`ABSENT` pathの`readEligibility()`と`assertEligibility()`を同一`CLAIM_RESERVATION_INELIGIBLE` recovery boundaryへ含める最小変更を確認した。Replay不在時は元のreader errorを再送する。
- `npm run build:spikes`後の対象Unitは12/12、`npm run typecheck:spikes`、対象ESLint、`git diff --check`が成功した。
- 専用loopback `awop_test`へ接続してTask Group Integration 9/9を実行した。child retry Barrierは同じReceiptへ収束し、副作用はClaim／Lease／Reservation／Execution／Command outbox各1件、変更payloadは`REPLAY_CONFLICT`で拒否された。
- Repository-wide Lint／Typecheck／Unit Test／BuildはPR #91変更後CIへ委譲する。
