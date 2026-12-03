# AWOP-06-03-R4: PR #91 現main統合後Migration/Fresh DB Gate

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（再レビュー追補。親Ticketの標準工数へ二重計上しない）
- 種別：PR再レビュー統合Follow-up
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) §9.1、[09 Interfaceと成果物](../../../requirements/09-interface-and-artifacts.md) §15.1
- 対応AC：AWOP-06-03のAC-03、20.1共通安全確認
- 親チケット：AWOP-06-03
- 対象Ticket：AWOP-06-03-R2、AWOP-06-04-R4
- 対象PR：#91
- 依存：AWOP-06-03-R2、AWOP-06-04-R4

## Group実行Context

- Canonical Group：`AWOP-06-03`
- Integration target：`main`
- Base SHA：`236ca61694fff2fbe8bce4cacdd831cc78e6aadf`
- Group Branch：`coordination/awop-06-03`
- Group Worktree：`/private/tmp/awop-06-03-group`
- Branch owner：Coordinator
- 現main確認SHA：`9e60a24f`
- 再レビュー対象Product Head：`7ec92685b1c03936b03c1a33ede08f19393cfdd5`
- PR：[#91](https://github.com/ka-akehi/ai-worker-operations-platform/pull/91)

## 目的

現main（PR #89後）と確定済みPR #90を取り込んだPR #91の統合Snapshotで、Artifact、Task Assignee、operation replayのMigration履歴・順序・Prisma schema・baseline／table-definition契約を一致させ、Fresh専用DBへ全Migrationを適用できる状態にする。

## レビュー指摘と仕様突合

- 現mainにはArtifact migration `00000000000020`〜`00000000000022`が存在し、PR #90のTask Assignee migrationとPR #91のoperation replay migrationが同じ番号帯を使う。
- 旧baseだけで成功したexact migration assertionは、現mainおよび確定済み#90を含むFresh DBで成立しない。
- Task Assigneeのlegacy data保護、operation replay snapshot、Artifact lifecycleの既存Contractを変更せず、combined orderを明示する必要がある。

## Write Scope

- `prisma/migrations/`（#90のTask Assignee／#91のoperation replay migrationをcombined orderへ整理する最小変更）
- `tests/integration/prisma-baseline.test.ts`
- `tests/integration/prisma-table-definitions.test.ts`
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-03-R4/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

現mainおよび確定済み#90の取り込み、`prisma/schema.prisma`／`prisma/models/`の競合解消、Task／Group受領Source、親Ticket、Area README、`EXECUTION_ORDER.md`はCoordinatorの統合または別Ticketで扱う。Artifact／Task Assignee／Replayの仕様を変更しない。追加Pathが必要な場合は実装を広げず、必要最小Pathと理由を`partial` ReportでCoordinatorへ返す。

## 対象

- [x] 現main、#90確定版、#91のMigration履歴を一意な実行順へ確定する
- [x] baseline／table-definitionのexact migration期待値をcombined履歴へ更新する
- [x] Prisma schema、Migration、table-definitionがArtifact、Task Assignee、Replay snapshotの双方を表す
- [x] Fresh DBで既存legacy guardと全Forward Migrationを確認する

## 受け入れ条件

- [x] 現main＋#90確定版＋#91のFresh `awop_test`へ全Forward Migrationが順序どおり適用できる
- [x] `prisma-table-definitions`と`prisma-baseline`がcombined migration履歴・table shapeで成功する
- [x] `npm run db:validate`、対象Typecheck、ESLint、`git diff --check`が成功する
- [x] 変更がWrite Scope内で、Artifact／Task Assignee／Replayの既存Contractを変更しない

## 検証

- [x] Fresh専用DB reset＋全Migration適用
- [x] Prisma baseline／table definition Integration Test
- [x] `npm run db:validate`
- [x] 変更対象Typecheck、ESLint
- [x] `git diff --check`

## Coordinator Acceptance Evidence (2026-09-07)

- Worker Summary `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-03-R4/20260907T082825Z-worker-2.md` と実差分を確認。変更はMigration／table-definition／R4 SummaryのWrite Scope内。
- Fresh `awop_test` resetで全Forward Migrationを適用成功（Artifact 20–22、Task Assignee 23、Replay 24を含む）。
- DB有効 `prisma-table-definitions` 6/6、baseline契約 2/2、`migration-recovery` 2/2が成功。
- `npm run db:validate`、repository-maintenance TypeScript、対象ESLint、Migration parity／whitespace、`git diff --check`が成功。
