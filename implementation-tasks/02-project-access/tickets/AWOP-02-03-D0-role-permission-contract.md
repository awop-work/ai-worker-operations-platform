# AWOP-02-03-D0: Role／Permission契約とSchema

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 4.3
- 対応AC：AC-06、20.1共通安全確認
- 親チケット：AWOP-02-03
- 依存：AWOP-02-02、ADR 0007

## 目的

Project単位の標準Role、有限Operation catalog、既定Permissionと最後のAdmin安全床を、既存Project／Membership境界を壊さずに永続化できる契約として固定する。

## Write Scope

- `prisma/schema.prisma`
- `prisma/migrations/00000000000004_awop_02_03_role_permissions/migration.sql`
- `src/control-server/authorization/role-permissions-contract.ts`
- `tests/unit/role-permissions-contract.test.ts`

適用済みMigration、Membershipの業務Mutation、API、Audit Writer、Capabilityは変更しない。新規Migrationは前方追加だけとする。

## 対象

- [ ] `ProjectRole`と`ProjectRolePermission`のProject境界、Role／Operationの有限値、Versionを定義する
- [ ] Project作成と既存Project Backfillで標準3 RoleとADR 0007の既定Permissionを表現できるSchema契約を定義する
- [ ] 最後のAdminが管理Operationを失う変更を拒否する不変条件を契約へ含める
- [ ] Unknown Role／Operation、Project越境、負のVersion、既存Project不整合を拒否するUnit Testを追加する

## 対象外

- Project作成Serviceへのseed接続、Role／Permission Mutation、API、Audit永続Writer
- Capability、Task受領、Runner、UI、汎用Policy Engine、階層Role、Custom Role Editor

## 受け入れ条件

- [ ] 標準3 Roleと8 Operationの契約が一意に定義され、未知値をfail-closedで拒否する
- [ ] 前方Migrationと既存Project Backfillの一貫性、Project複合境界、Version不変条件が確認できる
- [ ] Admin安全床の拒否が副作用なしで表現できる

## 検証

- [ ] Unit Test：Role／Operation catalog、既定Matrix、未知値、Version、最後のAdmin安全床
- [ ] Prisma Schema validationとMigration構文確認
- [ ] 専用DBが利用可能な環境でMigration／Backfillを確認する

## 実装メモ

方式と既定Matrixは`docs/adr/0007-w5-access-pairing-acceptance-baselines.md`に従う。Databaseへ平文CredentialやProject外の汎用Policyを保存しない。
