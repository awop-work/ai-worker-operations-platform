# AWOP-06-03-R2: PR #91 commit後応答喪失とoperation replay修正

- 状態：READY
- 優先度：P0
- 見積もり：3人日（レビュー追補。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) §9.1、[09 Interfaceと成果物](../../../requirements/09-interface-and-artifacts.md) §15.1
- 対応AC：AWOP-06-03のAC-03、20.1共通安全確認
- 親チケット：AWOP-06-03
- 対象Ticket：AWOP-06-03-C0、AWOP-06-03-C1
- 対象PR：#91
- 依存：AWOP-06-03-C0、AWOP-06-03-C1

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

受領Transactionがcommitした後に呼出し側だけが応答を失った場合、同じoperation IDと同じ実行内容のretryで保存済みのClaim／Lease／Reservation／Execution／Command bindingを返し、副作用を増やさない。同じoperation IDで内容が異なる場合だけ拒否する。

## レビュー指摘と仕様突合

- 要件15.1は、同じ操作IDと同じ実行内容の再受信では処理を繰り返さず保存済み結果を返し、同じ操作IDで内容が異なる場合は拒否する。
- 現Fault Testの「commit response was lost」はTransaction内queryをcommit前に失敗させるだけで、commit後の応答喪失を再現していない。
- 現retry Testは同じoperation IDの再実行をReservation conflictとして期待し、保存済み成功結果を回収できない。
- `command_outbox`にはProject内で一意なoperation ID、payload digest、Task／Execution／Runner Session bindingが既に永続化されているため、既存Recordから同一性と成功結果を再構成できる。

## Write Scope

- `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts`
- `tests/unit/awop-06-03-claim-reservation-faults.test.ts`
- `tests/integration/awop-06-03-same-task-concurrency.test.ts`
- `tests/integration/awop-06-03-overlap-fault-concurrency.test.ts`（応答喪失回帰に必要な最小変更だけ）
- `implementation-tasks/summaries/AWOP-06-03-R2/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

Schema／Migration、operation ID生成、Runner側Journal／Result処理、公開API、UI、Group受領境界、package設定、tsconfig、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。既存`command_outbox`と同一Transactionで確定したRecordだけをdurable replay sourceに使い、新しい重複台帳を追加しない。追加Pathが必要な場合は実装を広げず、必要最小Pathと理由を`partial` ReportでCoordinatorへ返す。

## 対象

- [ ] Project＋operation IDで既存START Commandを照合し、同じ実行内容なら保存済み受領結果を返す
- [ ] 同じoperation IDでもTask、actor、Runner／Session、restore generation、command kind／schema、payload digest、または永続bindingが異なる場合は安定した競合理由で拒否する
- [ ] retry時はEligibility再評価や新しいClaim／Lease／Reservation／Execution／outbox作成を行わず、最初の成功結果を回収する
- [ ] 実DB Transactionをcommitした後にresponseだけを失わせるFault Testを追加する
- [ ] commit後response lossからのretryで副作用が一組のまま同じ結果を返すことを確認する

## 受け入れ条件

- [ ] 同一operation ID＋同一payload／bindingのretryが最初と同じClaim、Lease、Reservation、Execution、Command、version、expiryを返す
- [ ] retry後も各占有Recordとoutboxは一件で、Task／Queue versionを再更新しない
- [ ] 同一operation ID＋異なるpayloadまたはbindingは保存済み結果を返さず、安定したreplay conflictとして拒否する
- [ ] Fault Testがcommit完了後の応答喪失を再現し、commit前rollback試験と区別される
- [ ] 既存の二User同時受領とReservation排他を維持する
- [ ] 変更がWrite Scope内で、局所Validationと`git diff --check`が成功する

## 検証

- [ ] operation replay Unit Test
- [ ] commit後応答喪失とretryのDB Integration Test
- [ ] 同一operation＋異なるpayload／binding否定系
- [ ] same-Task／overlap既存局所回帰
- [ ] 変更対象Typecheck、ESLint
- [ ] `git diff --check`
