# AWOP-06-04-R2: PR #90 Reject Assignee provenance修正

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（再レビュー追補。親Ticketの標準工数へ二重計上しない）
- 種別：PR再レビュー修正Follow-up
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) §9.1〜9.3
- 対応AC：AWOP-06-04のAC-04、AWOP-06-04-R1の拒否結果契約
- 親チケット：AWOP-06-04
- 対象Ticket：AWOP-06-04-R1
- 対象PR：#90
- 依存：AWOP-06-04-R1

## Group実行Context

- Canonical Group：`AWOP-06-04`
- Integration target：`main`
- Base SHA：`236ca61694fff2fbe8bce4cacdd831cc78e6aadf`
- Group Branch：`coordination/awop-06-04`
- Group Worktree：`/private/tmp/awop-06-04-group`
- Branch owner：Coordinator
- 再レビュー対象Product Head：`9462ada669afe07dd8643ebdc1d1e622196505ee`
- PR：[#90](https://github.com/ka-akehi/ai-worker-operations-platform/pull/90)

## 目的

子Taskの拒否結果に含む`assigneeUserId`を、requesterではなくTransactionで確認できたcurrent explicit Assigneeだけに限定する。Assigneeを確認できない拒否経路では`null`を返し、Dashboardや呼出し側へ誤った担当者を伝えない。

## レビュー指摘と仕様突合

- 要件9.1〜9.3では受領者とTaskの明示Assigneeを別の概念として照合する。
- R1はEligibility拒否でcurrent Assigneeを返すが、invalid／Project scope拒否とTask read failureを含む通常のpersistence errorでは、`actorUserId`を`assigneeUserId`へfallbackする。
- current Assigneeを読めていない経路でrequesterをAssigneeとして返すと、フィールドの意味と永続状態が一致しない。

## Write Scope

- `src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts`
- `tests/unit/awop-06-04-child-task-receipt-transaction.test.ts`
- `tests/integration/awop-06-04-child-task-receipt-transaction.test.ts`（実DB回帰が必要な最小変更だけ）
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-04-R2/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

Schema／Migration、単一Task Claim Transaction、Eligibility条件、公開APIの結果shape、UI、package設定、tsconfig、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。`actorUserId`を`assigneeUserId`の代替値にしない。追加Pathが必要な場合は実装を広げず、必要最小Pathと理由を`partial` ReportでCoordinatorへ返す。

## 対象

- [x] invalid childとProject scope拒否では、current Assignee未確認のため`assigneeUserId: null`を返す
- [x] Task read自体が失敗したpersistence errorでは`assigneeUserId: null`を返す
- [x] Task read後にcurrent Assigneeが確認できた状態で後続処理が失敗した場合は、そのcurrent Assigneeを拒否結果へ保持する
- [x] Eligibility拒否のcurrent Assignee／未割当`null`契約を維持する
- [x] requester／actorをcurrent Assigneeとしてfallbackしない

## 受け入れ条件

- [x] invalid／Project scope／Task read failureの全経路で、requesterが`assigneeUserId`として返らない
- [x] current AssigneeをTransaction内で確認済みの後続失敗では、拒否結果が確認済みAssigneeを返す
- [x] ASSIGNEE_MISMATCHと未割当の既存結果が、それぞれcurrent Assigneeと`null`を返す
- [x] 成功した兄弟Taskと失敗した子Taskの独立rollback契約を維持する
- [x] 変更がWrite Scope内で、局所Validationと`git diff --check`が成功する

## 検証

- [x] invalid／Project scope拒否Unit Test
- [x] Task read failureとread後persistence failure Unit Test
- [x] 既存Group Eligibility／rollback局所回帰
- [x] 変更対象Typecheck、ESLint
- [x] `git diff --check`

## Coordinator受入Evidence

- Source差分でinvalid／Project scope／Task read failureの未確認経路が`assigneeUserId: null`となり、Task read後の後続failureだけが確認済みcurrent Assigneeを保持することを確認した。
- requester／actorを`assigneeUserId`へfallbackする既存経路が除去され、結果shapeとEligibility条件は変更されていない。
- 対象Unit Test 11件、変更対象Typecheck／ESLint／build、`git diff --check`が成功した。Repository全体回帰は変更後PR CIで確認する。
