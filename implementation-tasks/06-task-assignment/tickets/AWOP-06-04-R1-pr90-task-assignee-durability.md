# AWOP-06-04-R1: PR #90 Task Assignee永続化と拒否契約修正

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（レビュー追補。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) §9.1〜9.3
- 対応AC：AWOP-06-04のAC-06
- 親チケット：AWOP-06-04
- 対象Ticket：AWOP-06-04-C0、AWOP-06-04-C1
- 対象PR：#90
- 依存：AWOP-06-04-C0、AWOP-06-04-C1

## Group実行Context

- Canonical Group：`AWOP-06-04`
- Integration target：`main`
- Base SHA：`236ca61694fff2fbe8bce4cacdd831cc78e6aadf`
- Group Branch：`coordination/awop-06-04`
- Group Worktree：`/private/tmp/awop-06-04-group`
- Branch owner：Coordinator
- Review開始時点のHead：`b3bd3ff79124228792f69f36c3d9dacf9727548c`
- PR：[#90](https://github.com/ka-akehi/ai-worker-operations-platform/pull/90)

## 目的

子Taskごとの明示Assigneeを永続状態の正本とし、Task Group単位のAssigneeを受領根拠にできないSchemaと受領境界へ修正する。拒否結果ではrequesterと現在の明示Assigneeを混同しない。

## レビュー指摘と仕様突合

- 要件9.1は受領前にTaskへ明示Assigneeを設定し、未割当Taskを受領不可にする。
- 要件9.2はTask Group自体にAssigneeを設定せず、子Taskごとに別々または同じAssigneeを設定できることを要求する。
- 現Schemaは`TaskGroupAssignment.assigneeUserId`を持つ一方、`Task`に受領前の明示Assigneeがなく、Integration TestもDBではなくfixtureの`assigneeUserId`を信頼している。
- 現拒否結果の`assigneeUserId`はcurrent Assigneeではなくrequesterを返し、フィールド名と値が一致しない。

## Write Scope

- `prisma/models/task-workflow.prisma`
- `prisma/schema.prisma`
- `prisma/migrations/`（本修正専用の新規Forward Migration一件だけ）
- `src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts`
- `tests/unit/awop-06-04-child-task-receipt-transaction.test.ts`
- `tests/integration/awop-06-04-child-task-receipt-transaction.test.ts`
- `tests/integration/prisma-baseline.test.ts`（Schema契約追随が必要な最小変更だけ）
- `tests/integration/prisma-table-definitions.test.ts`（Schema契約追随が必要な最小変更だけ）
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-04-R1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

既存Claim Transaction、EligibilityのRole／Permission／Conflict／Map判定、公開API、UI、package設定、tsconfig、既存Migration、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。Migrationは既存のGroup-level assignment dataを黙って破棄せず、非空ならfail-closedに停止する。追加Pathが必要な場合は実装を広げず、必要最小Pathと理由を`partial` ReportでCoordinatorへ返す。

## 対象

- [x] `Task`へnullableな明示Assigneeを永続化し、UserとのProject境界を含む参照整合性を持たせる
- [x] Group-level Assignee model／tableを受領の正本から除外し、Task Group自体へAssigneeを設定できる現行Schemaを廃止する
- [x] 子Task受領時はcallbackが申告する値だけでなく、同じTransaction内で読んだTaskの最新明示Assigneeとrequesterの一致を必須にする
- [x] 異なる二つの子Taskへ別Assigneeを実際に永続化し、それぞれの受領可否をTransaction内projectionから導出する
- [x] 拒否結果はrequesterとcurrent explicit Assigneeを区別し、`assigneeUserId`を返す場合は最新Assigneeまたは未割当の`null`を返す

## 受け入れ条件

- [x] Task Group自身にはAssigneeを保持せず、各Taskに別々または同じ明示Assigneeを永続化できる
- [x] DBに明示Assigneeがない子Task、またはrequesterと異なるAssigneeの子Taskは、fixture申告にかかわらず受領できない
- [x] DBに異なるAssigneeを持つ二子Taskを各Assigneeが受領でき、Claim／Lease／Reservation／Executionは各Taskの正しいUserへ結び付く
- [x] 拒否結果のactor/requesterとcurrent Assigneeが意味どおりに区別され、未割当は`null`である
- [x] 既存Group-level assignment dataを黙って失わず、Forward Migration、Prisma schema、baseline replayが一致する
- [x] 変更がWrite Scope内で、局所Validationと`git diff --check`が成功する

## 検証

- [x] C0／C1対象Unit Test
- [x] 子Task別Assignee、未割当、mismatch、rollbackのDB Integration Test
- [x] `npm run db:validate`
- [x] Prisma baseline／table definitionの対象Integration Test
- [x] 変更対象Source／TestのTypecheckとESLint
- [x] `git diff --check`

## Coordinator受入Evidence

- 専用local `awop_test`へ全22 Migrationをreset適用し、`00000000000021_awop_06_04_task_assignee`まで成功した。
- 子Task AssigneeのDB Integration Testは6件成功し、別Assignee、未割当、requester mismatch、rollback、同時受領を確認した。
- `prisma-table-definitions`の対象Testは1件成功し、Group-level table不在、Task Assignee column、User／Membership Foreign Key、現行partial index数を確認した。
- 一時DBの非空legacy `task_group_assignments`へForward Migrationを適用し、Migration拒否後もtableと1行が保持されることを確認した。
- Workerの局所Unit、Typecheck、ESLint、`npm run db:validate`、baseline static Test、`git diff --check`成功を差分と突合した。
