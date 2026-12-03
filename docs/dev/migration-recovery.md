# Migration・制約・復旧手順

この手順は、PrismaのMigration履歴を既存Baselineから前進させるときの検査、適用、失敗時の停止、復旧、再実行を定める。接続先の確認と実DB操作は、承認済みの専用Local PostgreSQLだけを対象にする。接続値、Credential、Password、Token、Raw Logは記録しない。

## 現在のMigration境界

現行の`prisma/schema.prisma`にはPostgreSQL Datasource、Prisma Client Generator、初期業務Table 38件が定義されている。`prisma/migrations`のBaseline `00000000000000_baseline`は空Migrationのまま維持し、最新Version `00000000000001_awop_table_definitions`が業務Table、Column、Index、Constraintを追跡する。

Forward Migrationには現行の業務Tableと、Prisma Schemaだけでは表現できない13件のPartial boundary Indexを含む。将来のTable・Column・Index・Constraintは対象とVersionを確定した新しいForward Migrationへ追加し、既存MigrationのSQLを編集しない。制約違反の否定Testと復旧記録も同じReview単位へ接続する。

専用Local PostgreSQLでのBaseline／Forward Migration適用、Test Databaseのreset後再適用、業務Table／Indexの明示Opt-in Integration TestのEvidenceは[AWOP-SCHEMA-EVIDENCE Summary](../../implementation-tasks/summaries/legacy/AWOP-SCHEMA-EVIDENCE/20260821T115814Z-worker-3.md)を参照する。既存Baseline、適用済みMigration、Migration lockはこの手順では書き換えない。

## 役割と記録

| 役割 | 責務 |
| --- | --- |
| Migration Operator | 対象Databaseの再確認、検査、適用、停止、再実行を行い、安全なMetadataだけを記録する。 |
| Application Owner | 旧Schemaと新Schemaを同時に扱う互換期間、Read/Write切替、後続の削除時点を確認する。 |
| Coordinator / Reviewer | 対象、変更範囲、失敗時の停止解除、`resolve`や再実行の許可を確認する。 |

Summaryへ記録する項目は、Migration名、Version、論理的なDatabase名、実行結果、停止理由、次の操作者、再実行前の確認結果に限定する。接続URL、Password、Credential、Token、完全なCommand出力、絶対Pathは記録しない。

## 前進Migrationの検査と適用

### 1. 対象とMigration treeを確認する

Migration Operatorは、実行前に専用Local PostgreSQL、開発用DatabaseとTest用Databaseの分離、実行対象Databaseを確認する。対象が不明、Local Host以外、共有・本番相当の可能性がある場合は停止する。

次に、作業TreeとMigrationの正本を確認する。Migration DirectoryはVersion順に並び、各Directoryに`migration.sql`が一つ存在し、適用済みMigrationのDirectoryやSQLを後から編集しない。

```sh
find prisma/migrations -mindepth 1 -maxdepth 1 -type d -print | sort
find prisma/migrations -mindepth 2 -maxdepth 2 -type f -name migration.sql -print | sort
npm run db:validate
npx prisma migrate status --schema=prisma/schema.prisma
```

`migrate status`は対象Databaseの適用済み・未適用・失敗状態を確認するRead-only検査として使う。Migration treeの静的なSchema差分を確認するときは、対象に応じて次を使う。`--from-migrations`を使う場合は、専用のShadow Databaseを別途確認し、接続値を出力しない。

```sh
npx prisma migrate diff \
  --from-empty \
  --to-schema-datamodel=prisma/schema.prisma \
  --script
```

現行の差分には38業務TableとSchema由来のIndex／Foreign Keyが含まれ、Forward Migrationには追加のPartial boundary IndexやCheckが含まれることを確認する。Schemaまたは既存MigrationのChecksum不一致、欠落した`migration.sql`、予期しないDirectory、PendingまたはFailed Migrationがあれば適用へ進まない。

### 2. 互換期間を決める

業務Schemaを追加するMigrationでは、適用前に次の記録を作る。

| 項目 | 記録内容 |
| --- | --- |
| Migration | VersionとMigration名 |
| Expand | 旧Applicationが動作できる追加Column・Table・Index |
| Compatible period | 旧Read/Writeと新Read/Writeを同時に許容する開始条件と終了条件 |
| Switch | 新Applicationだけが新Schemaへ依存する切替条件 |
| Contract | 旧Column・旧Indexを削除できる確認条件 |
| Operator / Reviewer | 実行者、Application Owner、Coordinator / Reviewer |
| Recovery | 失敗時に停止する地点、補正Migration、再実行条件 |

互換期間は固定の日数を推測せず、旧Client・旧Runner・旧Applicationが対象Databaseへ書き込まなくなったこと、読み取り切替と監視が確認できたことを終了条件にする。Expand、Switch、Contractを一つの不可逆操作へまとめない。

### 3. 開発用Databaseへ適用する

前項の検査と互換記録が完了し、対象が専用の開発用Databaseであることを再確認した後に、既存のMigrationを順番どおり適用する。

```sh
npm run db:migrate
npx prisma migrate status --schema=prisma/schema.prisma
```

適用後は最新Versionが適用済みでPendingでないこと、失敗Migrationがないことを確認する。`prisma migrate reset`を開発用Databaseへ実行しない。適用結果とVersionだけをSummaryへ残し、標準出力や接続値を転載しない。

### 4. Test Databaseで再現する

Test Databaseは開発用Databaseと別の専用Local Databaseであることを確認する。`db:test:reset`は破壊的なため、接続先が不明なら停止する。

```sh
npm run db:test:reset
RUN_DATABASE_INTEGRATION=1 RUN_PRISMA_GENERATE=1 \
  node --test dist/repository-maintenance/tests/integration/prisma-baseline.test.js
```

Test後にMigration statusとTest結果を確認し、開発用DatabaseのDataやMigration履歴を対象にしていないことを記録する。未設定、開発用と同一、Local Host以外の`TEST_DATABASE_URL`はReset ScriptのGuardでDB接続前に拒否される。

## Prisma外制約の追跡

部分Unique Index、部分Index、DB固有のCheckなどPrisma Schemaだけで表せない制約を追加する場合は、対象TableとColumnが同じ変更で存在することを確認してから、後続VersionのSQL Migrationへ記録する。

- Migration Directoryは通常のPrisma Version順で作り、`migration.sql`へSQLを保存する。
- SQLだけを先行適用せず、対象Table・ColumnのPrisma Migrationを先に適用可能な順序にする。
- Constraint名、対象Column、Predicate、適用Versionを手順とTest名から追跡できるようにする。
- 制約違反の否定Testは専用Test Databaseで合成Recordだけを使い、重複Insertまたは更新が非0で拒否されることを確認する。
- 適用済みSQL、Migration Directory、Checksumを後から編集しない。変更が必要なら新しい前進Migrationを作る。

現行Forward Migrationの13件のPartial boundary Indexと業務Table制約は、専用Test DatabaseのTable Evidenceおよび対象Integration Testで検証する。新しいPrisma外制約を追加する場合は、対象とVersionを確定し、`dist/repository-maintenance/tests/integration/migration-recovery.test.js`または対象固有の否定Testへ接続する。

## Migration失敗時の停止と復旧

### 共通の停止条件

次のいずれかを検出したら、Retry、Reset、Migration SQLの上書きを行わず停止する。

- `db:validate`、Migration tree検査、Schema差分、Migration statusが成功しない。
- `migration.sql`の欠落、Directory名の不整合、適用済みMigrationのChecksum不一致がある。
- 対象Database、Database分離、Local Host境界、承認済みOperatorが確認できない。
- PrismaのFailed Migration（例: `P3009`、`P3018`）、Migration File欠落（例: `P3015`）、非空DatabaseへのBaseline適用拒否（例: `P3005`）が発生する。
- 旧Applicationが新Schemaを扱えない、または互換期間の終了条件を確認できない。

停止時に記録するのは、Migration Version、論理的な対象Database、エラーCode、失敗段階、Databaseへ加わったことを確認できた変更の有無、次の操作者だけとする。Raw Logや接続情報は保存しない。

### 復旧の分岐

1. **適用前**: Migration treeまたはPreflightの不備なら、Databaseへ接続・変更せず、Operatorが修正案を作りReviewerの再確認を待つ。
2. **SQLがCommitされず失敗**: Database側に変更がないことをRead-only確認してから、Reviewerの許可を得て対象Migrationを`prisma migrate resolve --rolled-back <migration-name>`で失敗状態から戻す。再実行前にTree、Checksum、互換記録を再確認する。変更が残っている可能性があればこの分岐を使わない。
3. **SQLの一部が残った、または状態が不明**: 既存Migrationを編集・削除せず、Databaseの状態を確認する。必要なら補正用の新しい前進Migrationを作り、旧Applicationとの互換期間を維持してから再適用する。`migrate resolve --applied`は、SQL全体が別経路で正しく適用済みである証拠をReviewerが確認した場合だけ使う。
4. **適用済みだがApplicationが非互換**: Schemaを直接巻き戻さず、旧・新Applicationを同時に扱える状態へ戻して外部書き込みを止める。必要な戻し操作は新しい前進Migrationとして設計し、Contract削除は互換終了条件の確認後に行う。
5. **専用Test Database**: Test用Databaseだけであれば、対象URLとDatabase分離を再確認したうえで`npm run db:test:reset`から再現する。開発用・共有・本番相当DatabaseへResetを適用しない。

復旧後は、`npm run db:validate`、Migration tree、`migrate status`、対象Databaseの適用Version、互換期間、Integration Testの順に再確認し、成功結果を新しいSummaryへ記録する。過去の失敗Evidenceを成功結果として流用しない。

## 現在の未適用条件

- Baselineは空のまま維持され、現Schemaの38業務Tableと13件のPartial boundary IndexはForward Migrationで適用される。
- 将来用のTable・Column・Index・Constraintを先行作成せず、対象が確定した新しいForward Migrationへ追加する。
- 業務Schemaまたは制約を追加するときは、対象Table、前進Version、互換期間、制約SQL、否定Test、失敗時復旧を一つのReview単位で揃える。
