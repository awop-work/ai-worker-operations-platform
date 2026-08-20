# AWOP-01-10: Migration・制約・復旧手順

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/01-overview.md` 3.2、`requirements/10-deployment-and-quality.md` 17.2、18.2
- 対応AC：AC-03、AC-17の基盤条件
- 親チケット：AWOP-01-03
- 依存：AWOP-01-09

## 目的

前進Migration、Prismaで表せない制約、Migration失敗時の復旧手順を追跡可能にする。

## 対象

- [ ] 既存Versionから最新Versionへ進めるMigrationと検査手順を用意する
- [ ] 部分Unique IndexなどPrismaで表せない制約をSQL Migrationとして追跡できる形にする
- [ ] Migration失敗時の復旧またはRollback手順と互換期間の記録形式を定める

## 対象外

- 各領域の業務Table、Claimの排他方式、Backup、Restore世代、並行Transaction Test補助
- 本番DeployとRelease Runbook

## 受け入れ条件

- [ ] 既存Versionから最新VersionへMigrationを適用できる
- [ ] Prisma外の制約をSQL MigrationとVersionから追跡できる
- [ ] Migration失敗時に復旧手順と互換期間を参照できる

## 検証

- [ ] 既存DBから最新VersionへのMigration Test
- [ ] 制約違反の否定Test
- [ ] Migration失敗時の復旧手順確認

## 実装メモ

AWOP-01-09の接続と初期Migrationを再利用し、必要な制約だけを追加する。汎用Rollback Frameworkや未使用の互換Layerは作らない。
