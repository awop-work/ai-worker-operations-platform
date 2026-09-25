# AWOP-09-19-C10: Task個別の概要を保存・表示する

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.2、[03](../../../requirements/03-request-contract.md)
- 親：AWOP-09-19
- 依存：AWOP-09-19-C2
- 所有Repository：`awop-control-plane`

## 目的

Task Planで承認されたTask個別の目的文をTask作成時に保存し、Task詳細で概要として読めるようにする。

## Write Scope

- `prisma/models/task-workflow.prisma` と対応Migration
- `prisma/migrations/00000000000048_awop_09_19_c10_task_overview/migration.sql`
- `src/control-server/persistence/task-plan-repository.ts`
- `src/control-server/persistence/project-dashboard-read-model.ts`
- `src/app/api/projects/dashboard-read/route-serialization.ts`（契約の接続に必要な場合）
- 上記作成・読取のTest
- `tests/integration/awop-09-03-c0-i5-task-group-production-creation.test.ts`
- `tests/unit/awop-09-03-c0-i5-task-group-production-creation.test.ts`
- `tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts`

## 対象

- [ ] Task PlanのTask個別 `goal` が確定した場合にだけ、Task作成時にその文を保存する。Plan全体のGoalを複数Taskへ複写しない
- [ ] 既存Taskは不正確な説明を補完せず `null` とし、新しいTaskの概要を一覧・詳細APIへ返す
- [ ] Project境界、TaskとPlanの対応、既存の作成・更新Version、空値を検証する

## 対象外

- AIによる説明生成、既存Taskの推測Backfill、Web描画（C3）

## 受け入れ条件

- [ ] 同じPlanの複数Taskに異なる個別目的がある場合、各Taskに正しい概要が表示契約として返る
- [ ] 個別目的がないTaskと既存Taskは空値となり、Project外の値を参照しない
- [ ] Migrationと作成・読取のDB Testを通す

## 検証

- [ ] Migration、DB Integration、Unit、Typecheck、Lint、`git diff --check`
