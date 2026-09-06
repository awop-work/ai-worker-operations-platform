# AWOP-06-03-R1: PR #91 Eligibility snapshot鮮度修正

- 状態：BACKLOG
- 優先度：P0
- 見積もり：3人日（レビュー追補。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) §9.1
- 対応AC：AWOP-06-03のAC-03、20.1共通安全確認
- 親チケット：AWOP-06-03
- 対象Ticket：AWOP-06-03-C0、AWOP-06-03-C1
- 対象PR：#91
- 依存：AWOP-06-03-C0、AWOP-06-03-C1、AWOP-06-04-R1

## Group実行Context

- Canonical Group：`AWOP-06-03`
- Integration target：`main`
- Base SHA：`236ca61694fff2fbe8bce4cacdd831cc78e6aadf`
- Group Branch：`coordination/awop-06-03`
- Group Worktree：`/private/tmp/awop-06-03-group`
- Branch owner：Coordinator
- Review開始時点のHead：`1f7096e266dbf6bd525f83dc96136cf2b0b82f10`
- PR：[#91](https://github.com/ka-akehi/ai-worker-operations-platform/pull/91)

## 目的

受領Transaction開始後、Eligibility再読前に確定したAssignee、Membership／Permission、Conflict、Map、Queue、Runner条件の変更をstaleな成功として受理しない。Integration Testはcallbackへ渡された同じTransactionだけからEligibilityを再構成する。

## レビュー指摘と仕様突合

- 要件9.1は受領時に明示Assignee、Membership、Role／Permission、依存、競合、Queue、Runner／Repository Binding、Runner枠を再確認する。
- 現実装はSerializable Transaction内でEligibilityより先にDB lock/readを行い、そのsnapshot確立後に通常readするため、再読前に別Transactionがcommitした変更を最新値として見ない可能性がある。
- 現Integration Testはcallback引数のTransactionではなくroot clientで変更後の値を読み、手組みprojectionを注入しているため、同じserialization boundaryでの鮮度を検証していない。
- Task単位のdurable Assignee sourceは`AWOP-06-04-R1`で確立し、本Ticketはその契約を取り込んだSnapshot上で検証する。

## Write Scope

- `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts`
- `tests/integration/awop-06-03-same-task-concurrency.test.ts`
- `tests/integration/awop-06-03-overlap-fault-concurrency.test.ts`
- `tests/unit/awop-06-03-claim-reservation-faults.test.ts`（Transaction順序の回帰に必要な最小変更だけ）
- `implementation-tasks/summaries/AWOP-06-03-R1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

Schema／Migration、Task Assignee保存、Eligibility predicate／reason contract、Group受領境界、公開API、UI、package設定、tsconfig、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。`AWOP-06-04-R1`の受入済みSchema／MigrationはCoordinatorが先にGroup Branchへ統合する。追加Pathが必要な場合は実装を広げず、必要最小Pathと理由を`partial` ReportでCoordinatorへ返す。

## 対象

- [ ] Eligibility readerが同じTransactionの最初のsnapshot-relevant readとして現在条件を構成できる順序へ修正する
- [ ] Eligibility読取後の競合変更はSerializable conflict、version fence、または同等の同一境界でfail-closedにする
- [ ] Assignee、Membership／Permission、Conflict／Map、Queue、Runner条件のうち変更可能な各sourceが、staleな成功を許さないことを代表ケースで固定する
- [ ] Integration Testはcallback引数のTransactionだけを使い、root clientから最新projectionを注入しない
- [ ] 二User同時受領と重複WRITE Reservationの既存排他を維持する

## 受け入れ条件

- [ ] Transaction開始後かつEligibility再読前にcommitしたTask Assignee変更を、同じTransaction readerが観測して旧Assigneeの受領を拒否する
- [ ] PermissionまたはMap Versionの代表変更も、staleなEligibilityで成功せず安定した拒否またはserialization/version conflictになる
- [ ] root clientで読んだ値をEligibility objectへ注入するTest helperがなく、callback引数のTransactionから実DB状態を再構成する
- [ ] 変更後も同一Taskと重複WRITE範囲の成功数は最大一件で、失敗側に副作用を残さない
- [ ] 変更がWrite Scope内で、局所Validationと`git diff --check`が成功する

## 検証

- [ ] same-Task DB Barrier Integration Test
- [ ] Assignee／Permission／Map Versionのpost-start変更DB Integration Test
- [ ] overlap Reservation DB Integration Test
- [ ] 変更対象Unit Test、Typecheck、ESLint
- [ ] `git diff --check`
