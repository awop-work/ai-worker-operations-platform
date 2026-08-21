# AWOP-01-09: PostgreSQL・Prisma最小構成

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/01-overview.md` 3.2、`requirements/10-deployment-and-quality.md` 17.2、18.2
- 対応AC：AC-03、AC-17の基盤条件
- 親チケット：AWOP-01-03
- 依存：AWOP-01-01

## 目的

PostgreSQLへ接続し、Prisma Schemaと空DB向けMigrationを再現可能にする。

## 対象

- [x] PostgreSQL接続設定とPrismaの最小Schemaを作る
- [x] 空DBへ適用できる初期Migrationと実行Commandを用意する
- [x] Test DBを初期化する最小手順とSecretを含まないFixture境界を定める

## 対象外

- 各領域の業務Table、部分Unique Index、排他制約、並行Transaction補助
- 既存DBからの復旧手順、Backup、本番Deploy、横断E2E

## 受け入れ条件

- [x] 空DBへPrisma Schemaと初期Migrationを適用できる
- [x] 開発者ごとに同じ接続・初期化手順を再現できる
- [x] Fixtureと設定例にSecretが含まれない

## 検証

- [x] PostgreSQL接続とPrisma生成のIntegration Test
- [x] 空DBへの初期Migration Test
- [x] Secretを含まないFixture検査

## 実装メモ

既存のPackageと標準Prisma機能を使い、独自ORM層、汎用Migration Framework、業務Schemaは追加しない。

## Coordinator Review

専用Local PostgreSQLの`awop_dev`へ初期Baseline Migrationを適用し、`awop_test`をreset後に同じMigrationを再適用した。明示Opt-in Integration Testは4件成功し、Prisma生成、Host loopback接続、reset Guard否定ケース、Secretを含まない手順・Summaryを確認したため受入とする。
