# AWOP-01-09: PostgreSQL・Prisma最小構成

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/01-overview.md` 3.2、`requirements/10-deployment-and-quality.md` 17.2、18.2
- 対応AC：AC-03、AC-17の基盤条件
- 親チケット：AWOP-01-03
- 依存：AWOP-01-01

## 目的

PostgreSQLへ接続し、Prisma Schemaと空DB向けMigrationを再現可能にする。

## 対象

- [ ] PostgreSQL接続設定とPrismaの最小Schemaを作る
- [ ] 空DBへ適用できる初期Migrationと実行Commandを用意する
- [ ] Test DBを初期化する最小手順とSecretを含まないFixture境界を定める

## 対象外

- 各領域の業務Table、部分Unique Index、排他制約、並行Transaction補助
- 既存DBからの復旧手順、Backup、本番Deploy、横断E2E

## 受け入れ条件

- [ ] 空DBへPrisma Schemaと初期Migrationを適用できる
- [ ] 開発者ごとに同じ接続・初期化手順を再現できる
- [ ] Fixtureと設定例にSecretが含まれない

## 検証

- [ ] PostgreSQL接続とPrisma生成のIntegration Test
- [ ] 空DBへの初期Migration Test
- [ ] Secretを含まないFixture検査

## 実装メモ

既存のPackageと標準Prisma機能を使い、独自ORM層、汎用Migration Framework、業務Schemaは追加しない。
