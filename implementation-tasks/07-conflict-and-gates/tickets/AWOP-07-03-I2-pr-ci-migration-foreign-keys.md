# AWOP-07-03-I2: PR CI Migration外部キー整合

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.5、10.7
- 対応AC：AC-04、AC-05、AC-15
- 親チケット：AWOP-07-03
- 依存：AWOP-07-03-C0、AWOP-07-03-C1、AWOP-07-03-C2、AWOP-07-03-I1

## Write Scope

- `prisma/migrations/00000000000013_awop_07_03_conflict_decision/migration.sql`
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-03-I2/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Prisma Schema、製品Source、Repository、Test、既存Migration、C0〜C2／I1 Ticket、親Ticket、Area README、`EXECUTION_ORDER.md`、設定、Package、既存Summaryは変更しない。PR #82のUnit Testで検出されたforward migration外部キー認識失敗だけを、Migrationの制約内容と実行時意味を変えずに修正する。

## Group実行Context

- Canonical Group：`AWOP-07-03`
- Integration target：`main`
- Base SHA：`05414c8644871bacca3df16dcd7f15aaaa93b2b5`
- Group Branch：`coordination/awop-07-03-conflict-decision-recovery`
- Branch owner：Coordinator
- Group Worktree：本Group専用Worktree
- PR：`#82`

## 目的

Conflict Decisionのforward migrationが、既存のmigration整合検証と実DBの双方でSchema上の3つの外部キーを同一内容として提供するようにする。

## 対象

- [x] `conflict_decisions`の3つの外部キーを既存migration parserが認識できるSQL文単位へ整える
- [x] 外部キー名、列、参照先、`ON DELETE`、`ON UPDATE`を変更しない
- [x] TestやPrisma Schemaを変更せずに既存baseline検証を成功させる

## 受け入れ条件

- [x] PR #82で検出された`forward migration foreign keys missing`が解消する
- [x] Conflict Decision migrationの3つの外部キーがcurrent schemaと一致する
- [x] Migration適用と既存Conflict Decision DB Integrationが成功する

## 検証

- [x] Prisma baseline対象Test
- [x] `npm run db:validate`
- [x] Conflict Decision DB Integration Test
- [x] `git diff --check`

## Coordinator Review

2026-09-05にattempt 2のReport、Summary、実差分、Acceptance Criteriaを突合した。変更は既存の3外部キーを、同一の制約名、列、参照先、`ON DELETE RESTRICT`、`ON UPDATE CASCADE`のまま個別の`ALTER TABLE`文へ分けたものだけで、Test、Prisma Schema、製品Sourceは変更していない。

Coordinator独立確認はPrisma baseline対象Test 2件成功、`npm run db:validate`、`git diff --check`が成功した。さらに専用`awop_test`だけをresetして全forward migrationを適用し、Conflict Decision persistence／apply DB Integration 5件成功、skip 0を確認した。
