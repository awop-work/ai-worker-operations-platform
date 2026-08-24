# Test Database 並行Transaction検証

この手順とTestは、専用Local PostgreSQLの`awop_test`だけを対象に、Database／Test境界、同じVersionを期待する並行更新、DB制約違反のRollbackを検証する。業務のClaim、Lease、Change Reservation、Repository排他、Controllerの受領規則は定義しない。

## 対象と安全境界

- Test Database: `awop_test`
- 開発用Database: `awop_dev`（このTestから接続・reset・変更しない）
- Test: `tests/integration/prisma-test-db-concurrency.test.ts`
- Reset: `npm run db:test:reset`の専用Database／正規化identity Guardを利用する
- Opt-in: `RUN_DATABASE_INTEGRATION=1`を明示した場合だけDatabaseへ接続する
- 接続先: `TEST_DATABASE_URL`を使い、ProtocolはPostgreSQL、Hostはloopback、Database名は`awop_test`であることを接続前に検査する

Test、Document、Summary、Reportへ接続値、Credential、Password、Token、Raw Log、絶対Pathを記録しない。Docker Container、Volume、`awop_dev`、共有Database、外部Serviceの起動・停止・reset・削除はこのTaskで行わない。

## 実行前の確認

専用Local PostgreSQLのContainer、loopback公開、`awop_dev`／`awop_test`分離は、既存の[Local PostgreSQL手順](./local-postgresql.md)と[Table Evidence手順](./table-definition-evidence.md)に従って確認する。Test実行前に環境変数の設定有無だけを確認し、値は表示しない。

```sh
node -e 'for (const name of ["DATABASE_URL", "TEST_DATABASE_URL"]) console.log(`${name}=${process.env[name] ? "set" : "unset"}`)'
```

`TEST_DATABASE_URL`が未設定、PostgreSQL以外、loopback以外、`awop_test`以外の場合は、Testは接続せず失敗またはSkipとなる。`DATABASE_URL`とTest URLの分離は、Test DB resetを実行する場合にReset ScriptがProtocol、loopback Host、port、Database名を正規化して検査する。対象が不明なまま値を推測して接続しない。

## 初期化、実行、終了

### 1. SchemaとTest Databaseを準備する

Schemaの接続不要検証を先に行い、Test Databaseだけを既存Migrationから再現する。`db:test:reset`は破壊的なため、専用`awop_test`であることを確認した後に実行する。

```sh
npm run db:validate
npm run db:test:reset
```

`db:test:reset`は`TEST_DATABASE_URL`のGuardを通過した場合だけ、専用Test DatabaseへBaselineとForward Migrationを適用する。開発用Databaseへ`prisma migrate reset`を実行しない。

### 2. Testを明示Opt-inで実行する

```sh
RUN_DATABASE_INTEGRATION=1 \
  node --test dist/repository-maintenance/tests/integration/prisma-test-db-concurrency.test.js
```

Testは接続時に次を検査する。

- `TEST_DATABASE_URL`がPostgreSQL Protocolである
- URL Hostが`localhost`、`127.0.0.1`、`::1`のいずれかである
- URLのDatabase名が`awop_test`である
- 二つのPrisma Clientが同じ専用Test Databaseを使う

Opt-in未指定時はDatabase Clientを作成せず、Testは安全にSkipする。Opt-in指定時にGuardが失敗した場合も、Guardより前にDB接続やFixture作成を開始しない。

### 3. Fixtureと並行Transactionを検証する

TestごとにProcess／Counter由来の合成User／Project IDを生成し、次の手順を行う。

1. Setup TransactionでUserとProjectを作る。
2. 別々のPrisma ClientでProjectの初期Versionを読み、二つのTransactionを同時に更新待機へ進める。
3. 両方が同じExpected Versionで`UPDATE`を実行し、行LockとVersion条件により一方だけが1行更新、もう一方が0行更新になることを確認する。
4. 最終Versionが1であることを確認する。
5. `finally`でProjectとUserを削除し、FixtureをTest Databaseへ残さない。

別Testでは、同じUserのProvider numeric identityを二つのUserへ挿入し、Unique制約違反を発生させる。制約違反を含むTransaction全体をRollbackし、重複Fixtureが残らないことを確認する。

この並行更新は、SchemaのRecord Version条件とPostgreSQL Transactionの境界だけを検証する。Claim、Lease、Reservation、Queue、Runner枠、Repository範囲、業務RetryをTest補助へ追加しない。

### 4. 終了と再実行

各Testは、並行Transactionの完了後にFixtureを削除し、制約違反TestはTransaction RollbackでFixtureを破棄する。Testが失敗してもFixture cleanupを`finally`で実行する。Test終了後に必要なら、専用`awop_test`だけを対象に`db:test:reset`を再実行して同じMigrationから再現する。

`awop_dev`をresetしない。Docker Composeの`up`／`down`／`restart`／`rm`、Volume削除、一括Prune、未確認Resourceへの操作は行わない。

## 検証対象と成功条件

| Test／確認 | 成功条件 |
| --- | --- |
| Opt-inなし | DB接続なしでTestをSkipする |
| URL Guard | Protocol、loopback Host、`awop_test`を満たさない場合に接続前に失敗する |
| 並行Version更新 | 同じProjectの同じExpected Versionを競合させ、更新件数が`1`と`0`になる |
| 最終Version | 勝者一件後のProject Versionが`1`になる |
| Unique制約 | 重複User identityが拒否され、Transaction Rollback後にFixtureが残らない |
| Fixture境界 | Test終了後に合成User／Projectを残さない |
| Schema／Lint | `npm run db:validate`と対象TestのESLintが成功する |

実DB Testでは、専用`awop_test`への接続安全確認、Test reset、Migration適用、並行更新、制約違反、Fixture cleanupの結果だけをSummaryへ記録する。接続値や完全なCommand出力は記録しない。

## 失敗時の停止条件

- URL未設定、非PostgreSQL、非loopback、`awop_test`以外を検出した場合は接続せず停止する。
- `awop_dev`とTest Databaseが同一または分離不明の場合はreset・Testを実行しない。
- TransactionがTimeout、Fixture cleanup失敗、Migration Pending／Failedになった場合はRetryやDatabaseの推測操作を行わず、論理的なDatabase名、Test名、失敗段階だけをCoordinatorへ報告する。
- 外部Database、VPS、Backup先、共有Resourceへ接続しない。

## 業務Schemaとの境界

`prisma-test-db-concurrency.test.ts`は`projects.version`の期待値付き更新と既存Unique制約だけを利用する。業務の排他方式、状態遷移、外部副作用、Operation Replay、Runner timing、B-01〜B-08の未承認値を確定しない。範囲重複、旧Execution／Session／Generationの受領拒否、Operationの異Payload、Artifact Scan、Audit append-onlyは後続Controller／Integration Testの対象とする。

## Evidence

- `tests/integration/prisma-test-db-concurrency.test.ts`
- `scripts/database/reset-test-database.ts`
- `prisma/schema.prisma`
- `prisma/migrations/00000000000000_baseline/migration.sql`
- `prisma/migrations/00000000000001_awop_table_definitions/migration.sql`
- `docs/dev/local-postgresql.md`
- `docs/dev/table-definition-evidence.md`
