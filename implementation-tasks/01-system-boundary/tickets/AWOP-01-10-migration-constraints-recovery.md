# AWOP-01-10: Migration・制約・復旧手順

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/01-overview.md` 3.2、`requirements/10-deployment-and-quality.md` 17.2、18.2
- 対応AC：AC-03、AC-17の基盤条件
- 親チケット：AWOP-01-03
- 依存：AWOP-01-09

## 目的

前進Migration、Prismaで表せない制約、Migration失敗時の復旧手順を追跡可能にする。

## 対象

- [x] 既存Versionから最新Versionへ進めるMigrationと検査手順を用意する
- [x] 部分Unique IndexなどPrismaで表せない制約をSQL Migrationとして追跡できる形にする
- [x] Migration失敗時の復旧またはRollback手順と互換期間の記録形式を定める

## 対象外

- 各領域の業務Table、Claimの排他方式、Backup、Restore世代、並行Transaction Test補助
- 本番DeployとRelease Runbook

## 受け入れ条件

- [x] 既存Versionから最新VersionへMigrationを適用できる
- [x] Prisma外の制約をSQL MigrationとVersionから追跡できる
- [x] Migration失敗時に復旧手順と互換期間を参照できる

## 検証

- [x] 既存DBから最新VersionへのMigration Test
- [x] 制約違反の否定Test
- [x] Migration失敗時の復旧手順確認

## 実装メモ

AWOP-01-09の接続と初期Migrationを再利用し、必要な制約だけを追加する。汎用Rollback Frameworkや未使用の互換Layerは作らない。

## Coordinator Review

Coordinatorは、受入済みの業務Schema／Forward Migration、実DB Evidence、Migration Recovery Testを統合確認した。専用Local PostgreSQLの`awop_dev`へMigrationを適用し、`awop_test`をresetして再適用できること、38業務Table、13 Partial boundary Index、Project複合参照・重複・必須値・Generation・Stale Versionの否定境界を確認した。`docs/dev/migration-recovery.md`のinspection、compatibility、operator、rollback、安全なTest DB境界も対象Testで検証した。`npm run db:validate`、`npm run db:migrate`、`npm run db:test:reset`、実DB Integration Test、`npm test`、Lint、`git diff --check`は成功したため、AWOP-01-10を`DONE`とする。
