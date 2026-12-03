# AWOP-09-06-R5: PR #93 Migration履歴・Schema Gate追随

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：`requirements/09-interface-and-artifacts.md` 15.4、`requirements/10-deployment-and-quality.md` 18.1
- 親チケット：AWOP-09-06
- 依存：C0、C1、R1、R2、R3、R4、現行`origin/main`、PR #93再レビュー指摘

## 目的

PR #93で追加されたProvider Permission／Execution Policy SnapshotのMigrationを、既存のFresh DB／Migration履歴・Table Definition Gateへ正しく反映する。Project-scoped permissionのTable、Key、Foreign Keyがcurrent main統合後Snapshotで検証され、実装済みの認可・監査境界をTestの古い期待値が見逃さない状態にする。

## Write Scope

- `tests/integration/prisma-table-definitions.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-06-R5/` のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/**`、`prisma/**`、Migration、Schema、Provider Permission実装、Audit実装、他TicketのTest、Ticket状態、`implementation-tasks/README.md`、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。Migrationを削除・改名・並べ替えしてTestを通す変更、期待値を緩める変更、Credential／Tokenや環境値のTest／Log記録は禁止する。

## 対象

- [x] `_prisma_migrations` のexact expected historyへ、current main統合後の`00000000000023_awop_09_06_provider_permissions`、`00000000000024_awop_09_06_policy_version_revocation_audit`、`00000000000025_awop_09_06_project_scoped_owner_permission_audit`を既存履歴順どおり反映する
- [x] `project_provider_permissions`、`runner_provider_account_permissions`、`execution_policy_snapshots`のTable存在と、Project-scoped unique key／Foreign Key／Snapshot複合Scope制約をFresh DB Gateで検証する
- [x] 既存のProvider Permission／Execution Policy Snapshot MigrationのSecurity境界（Project分離、Version、Credential非保持）を期待値で固定し、Migration自体は変更しない

## 対象外

- Provider Permission、Execution Policy、Audit、Queue、Runnerの製品実装変更
- `prisma/migrations/**`、`prisma/schema.prisma`の変更
- Migration順序の改変、既存Gateのskip／optional化、Repository全体Full Checkの子Ticket内重複実行

## 受け入れ条件

- [x] `prisma-table-definitions` のexact migration historyがcurrent main統合後の全forward Migrationと一致し、重複番号を含む実順序を検証する
- [x] Fresh `awop_test`で全forward Migration適用後、Provider Permission 2 TableとExecution Policy Snapshot Table、Project／Owner／Permission／ExecutionのFK・複合Scope・Unique制約を非Skipで検証できる
- [x] Provider AccountのCredential／Token、環境値、Raw Log、ローカル絶対PathをTest／Error／Auditへ記録しない
- [x] 変更後PR #93のBuild／Lint／Typecheck／Unit Testがすべて成功する（Coordinatorが確認）

## 検証

- [x] 専用 `awop_test` をresetして全forward Migrationを適用し、`prisma-table-definitions`、`prisma-baseline`、`migration-recovery`の関連Gateを非Skipで確認する
- [x] 対象TestのESLint／Typecheck、`git diff --check`
- [x] 変更後PR #93 CI（Build／Lint／Typecheck／Unit Test）

## 実装メモ

PR #93再レビューで、既存のexact migration-history期待値がcurrent main統合後の09-06 Migration 23〜25を含まず、Fresh DB GateがProvider Permission／Execution Policy SnapshotのSchemaを検証できないことが判明した。要件に適合するMigrationと実装を変更せず、検証の正本だけをcurrent Migration treeへ追随させる。

## Coordinator確認（2026-09-08）

- WorkerのReport、Summary、実差分を確認し、変更が対象Integration TestとSummaryだけであること、`src/**`／`prisma/**`／Migration／Schemaを変更していないことを確認した。
- 専用`awop_test`をresetして全forward Migrationを適用し、`prisma-table-definitions` 6/6、`prisma-baseline` 4/4（Client生成を含む）、`migration-recovery` 2/2を非Skip・失敗0で確認した。
- 対象ESLint、Repository maintenance Typecheck、`git diff --check`はWorker Reportで成功している。この時点ではPR #93のHead更新後CIが未確認だったため、R5は`IN_PROGRESS`として保持した。

## Coordinator最終受入記録（2026-09-09）

- PR #93のマージ済みHeadを確認し、`gh pr view 93`の読み取り結果で状態`MERGED`、merge commit `2f907c2737f3565bd0a0f4dd368a4c761a52e0c7`、Build／Lint／Typecheck／Unit Testの各Checkが`SUCCESS`であることを確認した。
- Worker Report、Summary、実差分、専用`awop_test`の`prisma-table-definitions` 6/6、`prisma-baseline` 4/4、`migration-recovery` 2/2（すべて非Skip・失敗0）、対象ESLint／Typecheck／`git diff --check`を突合した。
- R5の対象、受け入れ条件、検証項目がすべて成立したため、`AWOP-09-06-R5`を`DONE`へ受け入れる。
