# AWOP-01-11: Test DB分離・並行Transaction補助

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/01-overview.md` 3.2、`requirements/10-deployment-and-quality.md` 17.2、18.2
- 対応AC：AC-03、AC-17の基盤条件
- 親チケット：AWOP-01-03
- 依存：AWOP-01-09、AWOP-01-10

## 目的

Test間のDB状態を分離し、後続領域が並行更新と制約違反を再現できる最小補助を用意する。

## 対象

- [x] TestごとのDB初期化、分離、終了手順を用意する
- [x] 並行Transactionを再現するTest補助を追加する
- [x] 制約違反と並行更新の否定Testを追加する

## 対象外

- Claim、Lease、Reservationなどの業務排他方式
- 各領域の業務Table、Production DB、Backup、横断E2E

## 受け入れ条件

- [x] Test間でDB状態が漏れず、同じFixtureから再現できる
- [x] 並行更新の競合と制約違反をTestで再現できる
- [x] 補助が本番の業務排他規則を確定しない

## 検証

- [x] Test DB分離のIntegration Test
- [x] 並行Transactionの再現Test
- [x] 状態漏れと制約違反の否定Test

## 実装メモ

AWOP-01-09とAWOP-01-10のMigration手順を再利用し、Test専用の短い補助に限定する。汎用Test Frameworkや業務Repositoryは追加しない。

## Coordinator Review

`tests/integration/prisma-test-db-concurrency.test.mjs` と `docs/dev/test-database-concurrency.md` の実差分、Workerの最終Review Summary、Coordinatorの専用 `awop_test` Evidenceを確認した。専用Test DBのreset、2 ClientによるExpected Version更新の`1`／`0`、最終Version `1`、Unique制約違反のTransaction rollback、Test後の合成Fixture残存数0を確認済みである。対象Test、`npm run db:validate`、Lint、file-size検査、`npm test`、`git diff --check`も成功し、AWOP-01-11を`DONE`とする。
