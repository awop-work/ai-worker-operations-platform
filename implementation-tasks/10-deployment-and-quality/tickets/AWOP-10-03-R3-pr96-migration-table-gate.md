# AWOP-10-03-R3: PR #96 Fresh DB Migration／Table Definition Gate

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正統合Follow-up
- 対応要件：[10 DeploymentとQuality](../../../requirements/10-deployment-and-quality.md) §17.1、§18.3、[13 Decisions](../../../requirements/13-decisions.md) B-04 Revision 1
- 対応AC：AWOP-10-03-C0のMigration／DB Gate、20.1共通安全確認
- 親チケット：AWOP-10-03
- 対象Ticket：AWOP-10-03-C0、AWOP-10-03-R1
- 対象PR：#96
- 依存：AWOP-10-03-R1

## Group実行Context

- Canonical Group：`AWOP-10-03`
- Integration target：`main`
- 現main SHA：`2f907c2737f3565bd0a0f4dd368a4c761a52e0c7`
- Group Branch：`coordination/awop-10-03`
- Group Worktree：`/private/tmp/awop-10-03-group`
- Branch owner：Coordinator
- レビュー開始時点のPR Head：`5355a66b587c2431fe3288d04f8a6e0c3f4ca177`
- 先行Capture修正の開始Head：`e74e87ee54f15c76363085f3aeb9bcb4adab83de`
- PR：[#96](https://github.com/ka-akehi/ai-worker-operations-platform/pull/96)

## 目的

PR #96のBackup migrationと、現mainの既存Migration履歴・Prisma schema・Fresh `awop_test`のTable Definition期待値を一致させる。

## レビュー指摘と仕様突合

- PR #96は`00000000000025_awop_10_03_backup_generation`を追加したが、現mainにも`00000000000025_awop_09_06_project_scoped_owner_permission_audit`が存在する。
- `tests/integration/prisma-table-definitions.test.ts`のexact migration listとexpected table setは、Backup migrationと`backup_generations`を含まず、現main統合後のFresh `awop_test`契約を検証できない。

## Write Scope

- `tests/integration/prisma-table-definitions.test.ts`
- `tests/integration/prisma-baseline.test.ts`（Fresh migration期待値追随に必要な最小変更だけ）
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-03-R3/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

Migration SQL、Prisma Schema／Model、Backup Source、Retention／Restore、外部Service、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。R1で確定したForward Migrationの物理名とSchemaを正本としてテスト期待値を更新する。追加Pathが必要な場合は実装を広げず、必要最小Pathと理由を`partial` ReportでCoordinatorへ返す。

## 対象

- [ ] exact migration listへ現mainの`00000000000025_awop_09_06_project_scoped_owner_permission_audit`、PR #96の`00000000000025_awop_10_03_backup_generation`、R1の後続Forward Migrationを適用順で含める
- [ ] expected table setへ`backup_generations`とR1で追加したPayload列／制約の契約を含める
- [ ] 専用`awop_test`のFresh reset＋全Forward Migrationが非Skipで成功する前提を固定する

## 対象外

- Migrationの番号変更、SQL／Schemaの設計変更（必要ならR1へ返す）
- 外部S3／IAM／Credential／Upload
- Repository-wide Full Check（最終SnapshotのPR CIへ委譲）

## 受け入れ条件

- [ ] Fresh専用`awop_test`へ全Forward Migrationが一度ずつ適用でき、Migration履歴のexact listが現main＋PR #96＋R1と一致する
- [ ] `prisma-table-definitions`が`backup_generations`とPayloadのcolumn／constraint／index契約を確認し、missing table／columnが0件である
- [ ] `prisma-baseline`および必要なDB Integrationが非Skip・失敗0で成功する
- [ ] 変更がWrite Scope内で、`npm run db:validate`、対象Typecheck、ESLint、`git diff --check`が成功する

## 検証

- [ ] Fresh `awop_test` reset＋全Migration適用
- [ ] `prisma-table-definitions` DB Integration
- [ ] `prisma-baseline` Integration
- [ ] `npm run db:validate`
- [ ] `git diff --check`

## 実装メモ

Migration directory名は文字列sortとPrismaの適用順を確認し、同じ数値prefixがあること自体を衝突とみなさない。実際の履歴とtable shapeが一致する期待値だけを更新し、Migration／Schemaをテスト側で再定義しない。
