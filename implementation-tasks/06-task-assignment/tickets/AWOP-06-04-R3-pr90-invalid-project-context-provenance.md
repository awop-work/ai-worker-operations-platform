# AWOP-06-04-R3: PR #90 不正ProjectContextのAssignee provenance修正

- 状態：BACKLOG
- 優先度：P0
- 見積もり：1人日（再レビュー追補。親Ticketの標準工数へ二重計上しない）
- 種別：PR再レビュー修正Follow-up
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) §9.1〜9.3
- 対応AC：AWOP-06-04のAC-04、AWOP-06-04-R2の拒否結果契約
- 親チケット：AWOP-06-04
- 対象Ticket：AWOP-06-04-R2
- 対象PR：#90
- 依存：AWOP-06-04-R2

## Group実行Context

- Canonical Group：`AWOP-06-04`
- Integration target：`main`
- Base SHA：`236ca61694fff2fbe8bce4cacdd831cc78e6aadf`
- Group Branch：`coordination/awop-06-04`
- Group Worktree：`/private/tmp/awop-06-04-group`
- Branch owner：Coordinator
- 再レビュー対象Product Head：`5c65880a73ece78127dea3e497816b132ab551d7`
- PR：[#90](https://github.com/ka-akehi/ai-worker-operations-platform/pull/90)

## 目的

`projectContext`の形式検証に失敗した子Taskを拒否するとき、current Task Assigneeを確認していない状態でrequesterを`assigneeUserId`へ返さない。未確認経路は`null`を返す。

## レビュー指摘と仕様突合

- 要件9.1〜9.3は受領者とTaskの明示Assigneeを別概念として扱い、Task Groupの拒否結果でも両者を混同しないことを要求する。
- R2でProject scope不一致は`null`になったが、`requireProjectContext`の例外経路だけがrequesterを`assigneeUserId`へ残す。
- current Assigneeを確認していないinvalid経路でrequesterを返すことは、R2の拒否結果契約と矛盾する。

## Write Scope

- `src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts`
- `tests/unit/awop-06-04-child-task-receipt-transaction.test.ts`
- `tests/integration/awop-06-04-child-task-receipt-transaction.test.ts`（不正ProjectContext回帰に必要な最小変更だけ）
- `implementation-tasks/summaries/AWOP-06-04-R3/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

Schema／Migration、単一Task Claim Transaction、Eligibility条件、公開APIの結果shape、UI、package設定、tsconfig、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。`actorUserId`を`assigneeUserId`の代替値にしない。追加Pathが必要な場合は実装を広げず、必要最小Pathと理由を`partial` ReportでCoordinatorへ返す。

## 対象

- [ ] actorUserIdが妥当でも`projectContext`が壊れた子Taskは`CHILD_TASK_RECEIPT_INVALID_INPUT`かつ`assigneeUserId: null`で拒否する
- [ ] 不正ProjectContext経路のUnit／DB Integration回帰を追加し、requesterをcurrent Assigneeとして返さないことを固定する
- [ ] 既存のvalid cross-project、未割当、mismatch、後続失敗のAssignee provenanceを維持する

## 受け入れ条件

- [ ] `requireProjectContext`失敗時にrequesterが`ChildTaskReceiptRejected.assigneeUserId`へ残らない
- [ ] 不正ProjectContextを含む子Taskが他の有効な兄弟Taskの成功と独立してrollbackされる
- [ ] 変更がWrite Scope内で、対象Unit／Integration、Typecheck、ESLint、`git diff --check`が成功する

## 検証

- [ ] 不正ProjectContextのUnit Test
- [ ] 子Task受領Integration Test（DB有効時）
- [ ] 変更対象Typecheck、ESLint
- [ ] `git diff --check`
