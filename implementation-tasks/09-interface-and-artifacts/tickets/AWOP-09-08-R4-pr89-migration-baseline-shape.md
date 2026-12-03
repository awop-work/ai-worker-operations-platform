# AWOP-09-08-R4: PR #89 Migration baseline shape追随

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（PR #89 CI追補）
- 種別：Integration Follow-up
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.1、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-10
- 親チケット：AWOP-09-08
- 対象Ticket：AWOP-09-08-R2
- 依存：AWOP-09-08-R2、AWOP-09-08-R3
- 対象PR：#89

## 目的

PR #89の変更後Head `fbca3f7`で失敗したRepository Unit Testを修正する。Artifact lifecycle Migrationの複数列追加を、既存baseline検証器が現行Prisma Schemaと同じ列集合として解釈できるSQL形へ変更し、Migrationの意味と既存Data移行を維持する。

## Write Scope

- `prisma/migrations/00000000000020_awop_09_08_artifact_lifecycle/migration.sql`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-08-R4/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Prisma model、Migration baseline検証器、Artifact Repository、Ingress、Test、Package、共有tsconfig、既存Ticket status、親Ticket、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。追加Pathが必要な場合は実装を広げず、必要Pathと理由を`partial` ReportでCoordinatorへ返す。

## Start Gate（2026-09-06）

- Group：AWOP-09-08
- Integration target：`main`
- Group Branch／PR Head Branch：`awop-09-08-artifact-storage`
- Base Snapshot：最新main統合後のPR Head `fbca3f7`
- 依存Gate：R2／R3は実差分、Acceptance Criteria、局所Validation、専用DB Gateを確認して`DONE`。
- CI Evidence：GitHub Actions Unit Test run `34023961976`で、`prisma-baseline.test`が`artifact_metadata`のforward migration列不一致で失敗。Build、Lint、Typecheckは成功。
- 原因：一つの`ALTER TABLE`に6個の`ADD COLUMN`を連結したSQLを、既存baseline検証器が最初の列の定義としてまとめて解釈している。
- 競合確認：同じMigrationを変更する`IN_PROGRESS`／`BLOCKED` Ticketはない。

## 対象

- [x] lifecycle 6列を既存baseline検証器が個別列として解釈できるMigration SQLへ変更する
- [x] 列名、型、NULL許可、Data移行、制約、Indexの意味を変更しない
- [x] baseline検証器やPrisma modelへ回避用分岐を追加しない

## 受け入れ条件

- [x] `artifact_metadata`のforward migration列が現行Prisma Schemaと一致する
- [x] Freshな専用PostgreSQL DBへ全Migrationを適用できる
- [x] legacy `DELETED` Data初期化とR2 lifecycle制約が維持される
- [x] 対象baseline Test、Repository maintenance typecheck、`db:validate`、対象Lint、`git diff --check`が成功する

## 検証

- [x] `npm run build:repository-maintenance`
- [x] `node --test dist/repository-maintenance/tests/integration/prisma-baseline.test.js`
- [x] `npm run typecheck:repository-maintenance`
- [x] `npm run db:validate`
- [x] 変更PathのESLintと`git diff --check`
- [x] Coordinator専用DB Gate：Fresh `awop_test`へのMigration replayとR2／R3対象DB Integration

## 実装メモ

MigrationはPR未統合であり、複数列追加を同じ順序の個別`ALTER TABLE ... ADD COLUMN ...;`へ分ける最小修正を優先する。既存baseline検証器を本Ticket都合で拡張しない。
