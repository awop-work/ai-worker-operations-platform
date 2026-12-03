# AWOP-06-03-R5: PR #91 Replay再照合とEligibility snapshot境界の回帰修正

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（再レビュー追補。親Ticketの標準工数へ二重計上しない）
- 種別：PR再レビュー修正Follow-up
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) §9.1、[09 Interfaceと成果物](../../../requirements/09-interface-and-artifacts.md) §15.1
- 対応AC：AWOP-06-03のAC-03／AC-04、AWOP-06-03-R1／R3のsnapshot・replay契約
- 親チケット：AWOP-06-03
- 対象Ticket：AWOP-06-03-R1、AWOP-06-03-R3
- 対象PR：#91
- 依存：AWOP-06-03-R3、AWOP-06-03-R4

## Group実行Context

- Canonical Group：`AWOP-06-03`
- Integration target：`main`
- Base SHA：`52bcad350ca3c67cabddf6dc5fe2afc92285673b`
- Group Branch：`coordination/awop-06-03`
- Group Worktree：`/private/tmp/awop-06-03-group`
- Branch owner：Coordinator
- Review開始時点のHead：`09d4ca933cf0adfc209d6b5ca0c0af52dbf9ba08`
- PR：[#91](https://github.com/ka-akehi/ai-worker-operations-platform/pull/91)

## 目的

R3で追加した同一operation replayの再照合が、通常の新規受領でEligibilityより先にSerializable snapshotを確立しないようにする。新規receiptではEligibilityを同じTransactionの最初のsnapshot-relevant readとして維持し、同一operationの競合だけをEligibility拒否後またはserialization retry後の同一境界で保存済みreceiptへ収束させる。

## レビュー指摘と仕様突合

- 要件9.1は、受領時にAssignee、Membership、Role／Permission、依存、競合、Queue、Runner／Repository Binding、Runner枠を再確認することを要求する。
- 要件15.1は、同じoperation IDと同じ実行内容の再受信では保存済み結果を返し、内容が異なる場合は拒否することを要求する。
- 現R3実装はroot preflightが`ABSENT`のときもTransaction callback冒頭で`readPersistedReplay()`を実行し、Eligibilityより先にsnapshotを固定するため、Permission／Mapだけのpost-start変更をstale成功として読める窓を再導入している。
- 同一operation raceのreconcileは、Eligibility-firstを壊さず、拒否前・serialization retry後に同じoperationの永続receiptを再評価する必要がある。

## Write Scope

- `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts`
- `tests/unit/awop-06-03-claim-reservation-faults.test.ts`
- `tests/integration/awop-06-03-same-task-concurrency.test.ts`
- `tests/integration/awop-06-03-overlap-fault-concurrency.test.ts`（Permission／Map freshness回帰に必要な最小変更だけ）
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-03-R5/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

Schema／Migration、Task Group受領境界、公開APIの結果shape、UI、package設定、tsconfig、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。root clientからEligibility projectionを注入せず、callback引数のTransactionだけを使う。新しいReplay台帳、内部metadata、operation identity形式は追加しない。追加Pathが必要な場合は実装を広げず、必要最小Pathと理由を`partial` ReportでCoordinatorへ返す。

## 対象

- [x] root preflightが`ABSENT`の新規receiptで、Eligibility readerが同じTransactionの最初のsnapshot-relevant readになる
- [x] 同一operation＋同一payload／bindingの同時retryがEligibility拒否へ逸れず保存済みreceiptへ収束し、既存副作用を一組に保つ
- [x] 同一operation＋異なるpayload／bindingが同時retryでも安定した`REPLAY_CONFLICT`で拒否される
- [x] Replay probe相当の後にPermissionまたはMap Versionだけがcommitされた場合、staleなEligibility成功を許さず拒否またはserialization／version conflictへ閉じる
- [x] 既存の二User同時受領、failed concurrent rollback、commit後response lossの契約を維持する

## 受け入れ条件

- [x] `ABSENT` preflight → Eligibility read → post-start Permission／Map変更のDB Barrierで、変更前snapshotによる受領成功が発生しない
- [x] `ABSENT` preflight → 先行receipt commit → retry継続のDB Barrierで、同一payload retryが最初と同じreceiptを返す
- [x] 同一operation＋異なるpayload／bindingのraceが保存済み結果を返さず`REPLAY_CONFLICT`になる
- [x] retry後もClaim、Lease、Reservation、Execution、outboxが各一件で、Task／Queue versionを再更新しない
- [x] 変更がWrite Scope内で、対象Unit／Integration、Typecheck、ESLint、`git diff --check`が成功する

## 検証

- [x] Eligibility-first順序のUnit Test
- [x] Permission／Map Version post-start変更のDB Barrier Integration Test
- [x] 同一operation同時retryと異なるpayload／bindingのDB Barrier否定系
- [x] 既存same-task／overlap／response-loss局所回帰
- [x] 変更対象Typecheck、ESLint
- [x] `git diff --check`

## Coordinator受入Evidence（2026-09-08）

- Report `worker-1 / attempt-02`を収集し、変更PathがWrite Scope内であることを確認した。
- Workerの対象Unit 32/32、対象TypeScript、ESLint、`npm run build:spikes`、`git diff --check`が成功した。
- 専用Postgresの`awop_test`でsame-task／overlap Integration 10/10が成功した。`ABSENT` preflightのEligibility-first、same-operation同一payload replay、異なるpayloadの`REPLAY_CONFLICT`、副作用一件性、Map Version post-start freshness、failed rollback、response lossを含む。
- Repository全体Full Checkと変更後PR CIはGroup統合／PR Gateへ委譲し、Ticket固有の未解決事項はない。
