# AWOP-06-03-R3: PR #91 同一operation同時retryのReplay収束

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：2人日（再レビュー追補。親Ticketの標準工数へ二重計上しない）
- 種別：PR再レビュー修正Follow-up
- 対応要件：[09 Interfaceと成果物](../../../requirements/09-interface-and-artifacts.md) §15.1、[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) §9.1
- 対応AC：AWOP-06-03のAC-04、AWOP-06-03-R2のReplay契約
- 親チケット：AWOP-06-03
- 対象Ticket：AWOP-06-03-R2
- 対象PR：#91
- 依存：AWOP-06-03-R2

## Group実行Context

- Canonical Group：`AWOP-06-03`
- Integration target：`main`
- Base SHA：`236ca61694fff2fbe8bce4cacdd831cc78e6aadf`
- Group Branch：`coordination/awop-06-03`
- Group Worktree：`/private/tmp/awop-06-03-group`
- Branch owner：Coordinator
- 再レビュー対象Product Head：`7ec92685b1c03936b03c1a33ede08f19393cfdd5`
- PR：[#91](https://github.com/ka-akehi/ai-worker-operations-platform/pull/91)

## 目的

同一operation IDのretryが初回preflight時点で`ABSENT`でも、先行Requestのcommit後にEligibility拒否へ逸れず、保存済みreceiptへ収束させる。同一operationでpayload／bindingが異なる場合は`REPLAY_CONFLICT`として拒否する。

## レビュー指摘と仕様突合

- 要件15.1は同じoperation IDと同じ実行内容の再受信で処理を繰り返さず、保存済み結果を返すことを要求する。
- R2実装のpreflight結果`ABSENT`がTransaction retry全体で固定され、同時retryがEligibility拒否へ到達してReplayを再確認できない経路がある。
- Serializable retryごと、およびEligibility拒否前に同じTransaction境界で永続Replayを再評価し、同一payloadを一組の副作用へ収束させる必要がある。

## Write Scope

- `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts`
- `tests/unit/awop-06-03-claim-reservation-faults.test.ts`
- `tests/integration/awop-06-03-same-task-concurrency.test.ts`（同一operation競合回帰に必要な最小変更だけ）
- `tests/integration/awop-06-02-C2-claim-failure-recovery.test.ts`（既存retry回帰に必要な最小変更だけ）
- `implementation-tasks/summaries/AWOP-06-03-R3/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

Schema／Migration、Task Group受領境界、Eligibility predicate、公開APIの結果shape、UI、package設定、tsconfig、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。既存Replay snapshot列とoperation identityを再利用し、新しい台帳や内部metadataを追加しない。追加Pathが必要な場合は実装を広げず、必要最小Pathと理由を`partial` ReportでCoordinatorへ返す。

## 対象

- [ ] preflightが`ABSENT`でも、Eligibility拒否前またはserialization retryごとに同じoperationのpersisted replayを再評価する
- [ ] 同一operation＋同一payload／bindingの同時retryが最初と同じreceiptを返し、副作用を一組に保つ
- [ ] 同一operation＋異なるpayload／bindingが安定した`REPLAY_CONFLICT`で拒否される
- [ ] 既存の二User同時受領、failed concurrent rollback、commit後response lossの契約を維持する

## 受け入れ条件

- [ ] DB Barrierで「retry preflightはABSENT → 初回がcommit → retry継続」を再現し、retryが保存済みreceiptへ収束する
- [ ] 同一operationの占有Recordとoutboxが一件のままで、Task／Queue versionを再更新しない
- [ ] 異なるpayload／bindingの同時retryが保存済み結果を返さず、Replay conflictとなる
- [ ] 変更がWrite Scope内で、対象Unit／Integration、Typecheck、ESLint、`git diff --check`が成功する

## 検証

- [ ] 同一operation同時retryのDB Barrier Integration Test
- [ ] 異なるpayload／bindingの否定系
- [ ] 対象Unit Test、Typecheck、ESLint
- [ ] `git diff --check`
