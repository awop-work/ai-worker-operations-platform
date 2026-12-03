# 業務Table定義の実DB Evidence

この手順は、受入済みのPrisma業務SchemaとBaseline後続のForward Migrationを、承認済みの専用Local PostgreSQLで再現検証するためのものです。対象は`awop_dev`（開発用）と`awop_test`（Test reset用）だけです。外部DB、共有DB、VPS、Backup先には接続しません。

## 対象と前提

- 専用Container: `awop-local-postgres`
- 接続Host／Port: `127.0.0.1:5432`だけ
- 開発用Database: `awop_dev`
- Test用Database: `awop_test`
- Migration: `00000000000000_baseline`、`00000000000001_awop_table_definitions`
- 対象Schema: `prisma/schema.prisma`
- 対象Test: `tests/integration/prisma-table-definitions.test.ts`
- DB接続値は、承認済みのローカル環境変数または専用Containerの既存認証注入だけから読み込み、文書、Test、Summary、Shell Traceへ出力しない。
- `awop_test`のresetは破壊的操作であるため、対象Databaseが専用Test DBであることを確認した後にだけ実行する。`awop_dev`はresetしない。

業務Tableの所有境界、Project複合参照、Version／Restore Generation、Secret非記録境界は[ADR 0002](../adr/0002-database-table-definitions.md)を正本とします。専用PostgreSQLのProvisioning条件と接続先Guardは[Local PostgreSQL手順](./local-postgresql.md)、Migration失敗時の停止・復旧は[Migration Recovery手順](./migration-recovery.md)を参照します。

## 実行前の安全確認

1. 専用Containerが稼働し、Host公開が`127.0.0.1:5432`だけであることを読み取り確認する。未確認のContainerを起動・停止・削除しない。
2. `DATABASE_URL`が`awop_dev`、`TEST_DATABASE_URL`が`awop_test`を指し、二つが異なることを値を表示せずに確認する。
3. `TEST_DATABASE_URL`が`localhost`、`127.0.0.1`、`::1`のいずれかを指すことを確認する。その他のHostならDB操作を開始しない。
4. Migration Tree、Schema、既存BaselineのChecksumを変更しない。適用済みMigrationのSQLを編集せず、差分は新しいForward Migrationで扱う。

環境変数の存在だけを確認する例:

```sh
node -e 'for (const name of ["DATABASE_URL", "TEST_DATABASE_URL"]) console.log(`${name}=${process.env[name] ? "set" : "unset"}`)'
```

この確認では、URL、Password、Credential、Tokenを表示しません。

## 再現手順

### 1. Schemaの静的検証

```sh
npm run db:validate
```

Schemaが有効であることを確認します。このCommandは業務Databaseへ接続しません。

### 2. 開発用DatabaseへForward Migrationを適用

`DATABASE_URL`が専用`awop_dev`を指すことを再確認した後、次を実行します。

```sh
npm run db:migrate
```

成功条件は、Baselineと業務Table Forward Migrationの2件が適用済みで、Pending Migrationがないことです。開発用Databaseへ`prisma migrate reset`を実行しません。

### 3. Test DatabaseをresetしてMigrationを再適用

`TEST_DATABASE_URL`が専用`awop_test`を指し、`DATABASE_URL`と異なることを再確認した後、次を実行します。

```sh
npm run db:test:reset
```

このCommandはTest用Databaseだけをresetし、BaselineとForward Migrationを順に適用します。未設定、開発用と同一、非Local Hostの`TEST_DATABASE_URL`は、DB接続前にReset Scriptが拒否します。

### 4. 業務TableとMigration状態を検証

```sh
RUN_DATABASE_INTEGRATION=1 \
  node --test dist/repository-maintenance/tests/integration/prisma-table-definitions.test.js
```

Testは`TEST_DATABASE_URL`だけを使用し、明示的に`RUN_DATABASE_INTEGRATION=1`を指定した場合にだけ接続します。URLのProtocol、Host、Database名がそれぞれPostgreSQL、Local Host、`awop_test`でなければ開始前に停止します。

Testは次を確認します。

- `_prisma_migrations`にBaselineと`00000000000001_awop_table_definitions`が適用済みである。
- ADRの初期業務Table 38件が存在する。
- Restore Generationの初期Current Markerが世代0である。
- Forward MigrationのPartial boundary Indexが13件存在する。
- Project複合参照を跨ぐRepository Runner Bindingが拒否される。
- 同一Project内のMembership重複とRepository識別子重複が拒否される。
- 必須値欠落と負のRestore Generationが拒否される。
- Expected Versionを条件にした更新で、古いVersionの更新が0件となり、現在値を上書きしない。
- Restore後のCurrent Generation Markerを通らない旧Generationの新Runner Session作成が0件となる。

Negative Fixtureは各Transaction内で作成し、失敗または明示Rollbackで全行を破棄します。Test Databaseに業務Fixtureを残しません。

## Success条件

検証を完了とするには、次をすべて満たします。

| 確認項目 | 成功条件 |
| --- | --- |
| 接続先 | 専用Container、Loopback Host、`awop_dev`／`awop_test`分離を確認できる |
| Schema | `npm run db:validate`が成功する |
| 開発用Migration | `npm run db:migrate`が成功し、2 Migrationが適用済みでPendingがない |
| Test reset | `npm run db:test:reset`が専用`awop_test`だけをresetし、2 Migrationを再適用する |
| Table状態 | 38業務Tableが存在する |
| Index状態 | Current／Active／Queued境界のPartial Index 13件が存在する |
| 制約Test | `prisma-table-definitions.test.ts`の6 Testが成功する |
| 情報境界 | Credential、Secret、Token、Raw Log、接続値、絶対PathをEvidenceへ記録しない |

## ADRとDB制約の境界

DBはNOT NULL、Project複合Foreign Key、Project内Unique、状態値、非負値、JSON構造、Current／Active境界を保護します。次の判断はDBの単純なConstraintだけではなく、Controller／受領Transactionで実装する後続境界です。

- 同一Operation IDの同一Payload Replayと異Payload拒否
- Command／Result／EventのSession、Execution、Restore Generation一致
- 旧Execution／旧Session／旧Restore Generationの受領拒否
- Change Reservationの範囲重複、Dependency Cycle、Task受領Atomicity
- Artifact Secret Scan、公開範囲、外部Gitの結果不明に対する再実行禁止

Integration Testの旧Generationケースは、Restore後に`is_current` Markerを条件に新Sessionを作る安全な書込み形を検証します。歴史上のGeneration行自体は監査・参照のため残るため、単純なForeign Keyだけで旧世代を失効させるものではありません。実際の受領Controllerは、現在Generation、Session、Execution、Operation Identityを同じTransaction境界で再確認します。

## 未承認B項目

次の値はこのEvidence、Schema、Migration、TestのDefaultへ固定しません。

- B-04: Artifact保持期間、削除猶予、暗号化、鍵管理
- B-06: Runner配布形式、署名、notarization
- B-07: 外部Resource、Backup先、配置地域、契約・費用
- B-08: Heartbeat、Offline、Lease、停止猶予などの正式時間値

承認前は専用Local PostgreSQLでの検証対象をDatabase、Migration、制約、Test resetに限定し、外部BackupやVPSへ接続しません。

## 失敗時の切り分け

| 症状 | 確認 | 対応 |
| --- | --- | --- |
| `TEST_DATABASE_URL`が未設定 | 環境変数名だけを確認 | 値を記録せず、専用`awop_test`のLocal URLを設定してから再実行する |
| 同一Database／非Local Host拒否 | `npm run db:test:reset`のGuard結果を確認 | 開発用DBや外部Hostへ変更せず、専用Test DB分離を再確認する |
| 接続拒否 | Container名、Status、Loopback Portを読み取り確認 | 未確認Resourceを操作せず、CoordinatorへBlockerを返す |
| Pending／Failed Migration | `npm run db:validate`、Migration Tree、`migrate status`を確認 | 適用済みSQLを編集せず停止し、Migration Recovery手順に従う |
| Table／Index数が不足 | 対象Database名とMigration履歴を確認 | `awop_test`だけを再確認後にresetし、`awop_dev`をresetしない |
| Negative Testが失敗 | 失敗Test名と制約境界を確認 | Fixtureは合成値だけにし、DBへRaw Logや接続情報を出力しない |
| 既存Baseline Testが空Schema前提で失敗 | `dist/repository-maintenance/tests/integration/prisma-baseline.test.js`の期待値を確認 | 業務Schema導入後のBaseline Test更新は別Taskで扱い、今回のwrite scope外を変更しない |

失敗時に記録するのは、論理的なDatabase名、Migration名、Test名、エラーCode、失敗段階、DB変更の有無、次の操作者だけです。接続URL、Password、Credential、Token、Raw Log、絶対Path、完全なDiffは記録しません。

## 検証Evidence

- `prisma/schema.prisma`
- `prisma/migrations/00000000000000_baseline/migration.sql`
- `prisma/migrations/00000000000001_awop_table_definitions/migration.sql`
- `scripts/database/reset-test-database.ts`
- `tests/integration/prisma-table-definitions.test.ts`
- [AWOP-SCHEMA-IMPLEMENTATION Summary](../../implementation-tasks/summaries/legacy/AWOP-SCHEMA-IMPLEMENTATION/20260821T105112Z-worker-2.md)
- [AWOP-01-12実DBEvidence Summary](../../implementation-tasks/summaries/tickets/01-system-boundary/AWOP-01-12/20260820T222949Z-worker-3.md)

実行結果は、対象Taskの`implementation-tasks/summaries/legacy/AWOP-SCHEMA-EVIDENCE/`へUTC時刻付きSummaryを追加します。SummaryにもSecret、Credential、Token、接続値、Raw Log、絶対Pathを記録しません。
