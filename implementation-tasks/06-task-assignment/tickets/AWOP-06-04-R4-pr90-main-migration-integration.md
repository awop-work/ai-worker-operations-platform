# AWOP-06-04-R4: PR #90 現main統合後Migration/Fresh DB Gate

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（再レビュー追補。親Ticketの標準工数へ二重計上しない）
- 種別：PR再レビュー統合Follow-up
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) §9.1〜9.3
- 対応AC：AWOP-06-04のAC-06、20.1共通安全確認
- 親チケット：AWOP-06-04
- 対象Ticket：AWOP-06-04-R1
- 対象PR：#90
- 依存：AWOP-06-04-R1、AWOP-06-04-R2

## Group実行Context

- Canonical Group：`AWOP-06-04`
- Integration target：`main`
- Base SHA：`236ca61694fff2fbe8bce4cacdd831cc78e6aadf`
- Group Branch：`coordination/awop-06-04`
- Group Worktree：`/private/tmp/awop-06-04-group`
- Branch owner：Coordinator
- 現main確認SHA：`9e60a24f`
- 再レビュー対象Product Head：`5c65880a73ece78127dea3e497816b132ab551d7`
- PR：[#90](https://github.com/ka-akehi/ai-worker-operations-platform/pull/90)

## 目的

現main（PR #89後）のArtifact migrationを取り込んだPR #90の統合Snapshotで、Migration名・順序・Prisma schema・baseline／table-definition契約を一致させ、Fresh専用DBへ全Migrationを適用できる状態にする。

## レビュー指摘と仕様突合

- 現mainにはArtifact migration `00000000000020`〜`00000000000022`が存在し、PR #90のTask Assignee migration `00000000000021`と番号・履歴が衝突する。
- 旧baseだけで成功したexact migration assertionは、現main統合後のFresh DBで成立しない。
- 既存のlegacy `task_group_assignments`非空時fail-closedとTask Assigneeの永続契約は維持する。

## Write Scope

- `prisma/migrations/`（Task Assignee migrationの新しいForward番号への移動／SQLは最小変更）
- `tests/integration/prisma-baseline.test.ts`
- `tests/integration/prisma-table-definitions.test.ts`
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-04-R4/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

現mainの取り込み自体、`prisma/schema.prisma`／`prisma/models/`の競合解消、親Ticket、Area README、`EXECUTION_ORDER.md`、既存Migration SQL、Task受領Source／TestはCoordinatorの統合または別Ticketで扱う。Artifactの仕様・Migrationを変更しない。追加Pathが必要な場合は実装を広げず、必要最小Pathと理由を`partial` ReportでCoordinatorへ返す。

## 対象

- [x] 現mainとPR #90のMigration履歴を一意な順序へ確定し、Task Assignee migrationを衝突しない番号へ整理する
- [x] baseline／table-definitionのexact migration期待値を現main統合後の履歴へ更新する
- [x] Prisma schema、Migration、table-definitionがTask AssigneeとArtifactの双方を表す
- [x] legacy non-empty `task_group_assignments`のfail-closedを維持する

## 受け入れ条件

- [x] 現main統合後のFresh `awop_test`へ全Forward Migrationが順序どおり適用できる
- [x] `prisma-table-definitions`と`prisma-baseline`がcombined migration履歴・table shapeで成功する
- [x] `npm run db:validate`、対象Typecheck、ESLint、`git diff --check`が成功する
- [x] 変更がWrite Scope内で、Task Assignee／Artifactの既存Contractを変更しない

## 検証

- [x] Fresh専用DB reset＋全Migration適用
- [x] Prisma baseline／table definition Integration Test（9 passed、0 failed、1 skipped）
- [x] `npm run db:validate`
- [x] 変更対象Typecheck、ESLint
- [x] `git diff --check`

## Coordinator Acceptance Evidence（2026-09-07）

- Fresh専用`awop_test`をresetし、Artifact `00000000000020`〜`00000000000022`の後にTask Assignee `00000000000023`まで全Forward Migrationを適用できることを確認。
- DB有効の`prisma-baseline`／`prisma-table-definitions`を同じFresh Snapshotで実行し、9 passed、0 failed、1 skipped（明示的なClient生成ケース）を確認。
- `npm run db:validate`、`tsc -p tsconfig.repository-maintenance.json --noEmit`、対象ESLint、Migration recovery、`git diff --check`のWorker Evidenceを確認。
- 変更はMigrationの23への移動、table-definition期待値／fixture、Summaryだけで、Artifact SQL／Schema／Task Assignee Contractは不変。
