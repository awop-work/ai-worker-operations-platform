# Local PostgreSQL 開発手順

この手順は `AWOP-01-13` で専用Local PostgreSQLを準備し、`AWOP-01-12`（`AWOP-01-09`の実DBEvidence）へ引き渡すための、開発用DatabaseとTest reset用Databaseを分離した確認手順です。実DBへ接続する前に、接続先が専用のLocal資源であることを確認します。

## 現在の判定

2026-08-21時点でnative PostgreSQLの実行ファイルは確認できませんが、承認済みの専用Docker資源はProvision済みです。

- native PostgreSQLの実行ファイルとServer Process
- 専用Docker以外の既存Resourceを流用したPostgreSQL

ProvisionしたResourceは次のとおりです。

- Image: `postgres:16-alpine`、PostgreSQL 16.15、取得DigestはSummaryへ記録済み
- Container: `awop-local-postgres`
- Volume: `awop-local-postgres-data` をDatabase保存先として専用利用
- Host公開: `127.0.0.1:5432` のみ
- Database: `awop_dev`（開発用）と `awop_test`（Test reset用）

Host側のloopback接続、Database分離、専用Container再起動後のDatabase復帰を確認しました。既存の別用途Container、共有Resource、外部Resourceは変更していません。BaselineとForward Migration、Test DB reset、業務Table／Indexおよび並行Transactionの実DB Evidenceは、受入済みのSchema／Local PostgreSQL Summaryへ記録しています。

## Repositoryで再現するCompose定義

`docker-compose.local-postgres.yml` は、上記の承認済み構成を新しい専用環境で再現するための定義です。既存の `awop-local-postgres` を作り直す定義ではありません。

- Service: `postgres`
- Image: `postgres:16-alpine`, pinned to the approved digest `sha256:cf78e76683b9ca8c5733cbbdce6c9262b45b6767934dd0a95e671f9a0fc20685`
- Container: `awop-local-postgres`
- Named volume: `awop-local-postgres-data`
- Development database: `awop_dev`（`POSTGRES_DB`）
- Test database: `awop_test`（初回Volume初期化時に `docker/postgres/init/01-create-test-database.sql` が作成）
- Host公開: `127.0.0.1:5432` だけ
- Healthcheck: Container内の `pg_isready` で `awop_dev` のReady状態を確認

Compose定義にはUser／Passwordの値を含めず、`AWOP_POSTGRES_USER` と `AWOP_POSTGRES_PASSWORD` をローカルSecretとして設定します。値はGit管理対象のファイル、`.env.example`、Summary、Report、Shell Traceへ保存しません。`POSTGRES_PASSWORD` は公式Imageの初回初期化に必要なため、未設定のまま起動しないようCompose側で必須変数にしています。

初回セットアップでは、Repository rootで `make setup` を実行すると、権限`600`の`.env.postgres.local`を含むローカル設定が作られます。このファイルはrootの`.gitignore`で除外されます。既存設定がある場合は上書きせず検証します。Credentialや鍵は画面へ表示しません。

`make setup`が`awop-control-plane/.env`、`.env.local`、`opt/`に何もない状態の初回作成専用です。既存のControl Plane設定がある場合は、そのDatabase接続先を検証し、別のPostgreSQL設定ファイルを作りません。新しいDocker Databaseを構成する場合は、既存Resourceへ影響しないことを先に確認してください。

新しい専用Resourceを作る場合は、他Resourceと重ならないContainer名、未使用のloopback Port、専用Volume名を`.env.postgres.local`に追加します。たとえば`5433`が未使用の場合は、次の設定を使えます。

```dotenv
AWOP_POSTGRES_CONTAINER_NAME=awop-local-postgres-dev
AWOP_POSTGRES_HOST_PORT=5433
AWOP_POSTGRES_VOLUME_NAME=awop-local-postgres-data-dev
```

Portを既定の`5432`以外にする場合は、同ファイルの`DATABASE_URL`と`TEST_DATABASE_URL`のPortも合わせます。値を画面やShell Traceへ表示しません。

### 既存Resourceとの対応と安全確認

既存Resourceを変更する前に、値を含まない読み取り確認を行います。

```sh
docker inspect awop-local-postgres --format '{{.Name}}|{{.Config.Image}}|{{.State.Status}}|{{range .Mounts}}{{.Name}}->{{.Destination}}{{end}}'
docker port awop-local-postgres 5432/tcp
docker volume inspect awop-local-postgres-data --format '{{.Name}}'
```

既存のContainer、Volume、Port、Databaseが確認できた場合、このCompose定義の静的検証だけを行い、既存Resourceへ `up`、`down`、`rm`、`restart`、Volume削除、一括Pruneを実行しません。新しい専用環境を作る場合も、対象と破棄方法をCoordinatorが確認した後、既存Resourceと異なる名前・Port・Volumeを明示して別Taskで行います。

### Compose静的検証

Credentialを表示せずにCompose構文を確認するため、ローカル設定ファイルと`--quiet`を使います。実際の値は記録しません。

```sh
make db-config
```

この確認は定義の構文、必須Environment、Volume、Healthcheck、Port Bindを検証するだけで、Container作成・起動は行いません。Make targetはCredential値を出力しません。

### 新しい専用環境の初回起動

既存Resourceがないこと、専用Resourceの名前・Volume・Portが別用途と重複しないことを読み取り確認し、Coordinatorの承認を得た後だけ、承認済みのローカルSecret注入方法で次を実行します。

```sh
make db-up
```

このtargetは既定のContainer、Volume、Host Portだけを使います。既定Resource名がカスタムされている場合は停止するため、このtargetを使わずCoordinatorと対象を確認した専用手順を適用します。

公式Imageの初回Volume初期化時だけ `01-create-test-database.sql` が実行され、`awop_test` が `awop_dev` と別Databaseとして作成されます。既存Volumeでは初期化Scriptは再実行されないため、既存Databaseを破壊的に作り直しません。

起動後は `docker compose --env-file .env.postgres.local -f docker-compose.local-postgres.yml ps` と値を含まない `docker inspect`／`docker port`、Container内のDatabase名確認でHealthcheck、専用Volume、loopback Bind、`awop_dev`／`awop_test`の分離を確認します。初回に`make setup`が作成したControl Planeの`.env`、`.env.local`、`opt/database-url`は、Compose用設定と同じ接続先を使います。接続先を手動で変更した場合は、3か所で開発・Test DatabaseとCredentialを一致させ、`make setup`で再検証します。秘密値をRepositoryへ追加しません。

### 起動後のMigrationとTest reset

接続先がloopbackで、二つのDatabaseが別であることを確認してから実行します。

```sh
make db-migrate
```

`make db-migrate` は接続設定とDB資格情報が同じローカルの `awop_dev` を指すことを確認し、Rust版の `awop-db` で未適用のSQLを実行します。既存の `_prisma_migrations` の履歴とチェックサムを引き継ぎます。`npm run db:test:reset` は `TEST_DATABASE_URL` の `awop_test` だけをresetし、Protocol、loopback Host、port、Database名を正規化して開発DBとの同一性をGuardで確認します。Test resetは破壊的なので、対象Database名が `awop_test` であることを確認できない場合は実行しません。

Rust Control Plane のDB・HTTP結合試験は、ローカルDockerに保存された上記のPostgreSQL 16イメージで実行します。

```sh
make db-test
```

このコマンドはループバック上の空きポートを使い、使い捨てのコンテナ内に移行・HTTP試験用のDBを作ります。PostgreSQLのデータはtmpfsに置き、終了時にコンテナを削除します。旧TypeScript版の比較には `make db-test-legacy` を使います。この比較用コマンドはローカルの `awop_test` を初期化するため、保存が必要なデータは先に退避してください。

### 停止・再作成・破棄

既存の承認済みResourceに対してこのCompose定義を適用する場合は、状態変更を行わずCoordinatorへ返します。新しい専用環境の停止・再作成・破棄が別途承認された場合でも、対象Serviceだけを明示し、共有Compose環境、未確認Container、Volume、一括Pruneへ範囲を広げません。`docker compose down -v`、`docker volume rm`、`docker system prune` は使用しません。

## AWOP-01-13 Provisioning Gate

このTaskの割り当てだけでは、Docker Image取得やResource作成の承認とはみなしません。Coordinatorがユーザーの明示承認を取得し、対象、影響範囲、破棄方法を確認するまで、次の状態変更を実行しません。今回のProvisioningでは、Coordinatorの承認確認後に対象Resourceだけを変更しました。

- `postgres:16-alpine` のPull
- `awop-local-postgres`専用Containerの作成・Port公開
- 専用Volumeの作成・破棄
- 既存Containerの停止・再起動・削除、Compose全体操作

承認後も、次のResourceだけを対象にします。

| Resource | 必須条件 |
| --- | --- |
| Image | 公式 `postgres:16-alpine`、Digest `sha256:cf78e76683b9ca8c5733cbbdce6c9262b45b6767934dd0a95e671f9a0fc20685`、Pull前に承認済み |
| Container | `awop-local-postgres`、他のContainerと共有しない |
| Volume | 専用Volume一つ、既存Volumeを流用しない |
| Host公開 | `127.0.0.1:5432` だけ。外部InterfaceへBindしない |
| Database | 開発用とTest用を別Databaseとして作成 |

### 承認後のLifecycle

Credentialはローカルの承認済みSecret注入方法だけで渡し、Repository、Summary、Shell Traceへ保存しません。Container作成時は専用Volumeと `127.0.0.1:5432` のBindだけを指定し、既存の `db`、`test-db`、MySQL、共有Volumeを参照しません。作成後は、次の読み取り確認を行います。

```sh
docker image inspect postgres:16-alpine --format '{{json .RepoDigests}}'
docker inspect awop-local-postgres --format '{{.Name}}|{{.Config.Image}}|{{.State.Status}}|{{range .Mounts}}{{.Name}}->{{.Destination}}{{end}}'
docker port awop-local-postgres 5432/tcp
```

完全な `docker inspect` は環境変数を含む可能性があるため、値を出力しません。

起動・停止は専用Container名を明示して行います。再作成では専用Containerと専用Volumeだけを対象にし、破棄は専用DatabaseのEvidence取得とCoordinatorの破棄承認後に限ります。`docker compose down`、一括削除、未確認Resourceへの操作は行いません。起動・停止・再作成・破棄の各結果は、Version、Resource名、Local Bind、Database名だけをSummaryへ記録します。

今回のProvisioningではGateを通過し、Image Pull、専用Volume/Container作成、Port公開、Database作成を完了しました。以後の再作成・破棄は、対象を専用Resourceに限定し、Coordinatorの承認を再確認してから実行します。

## 安全境界

- 対象Hostは `localhost`、`127.0.0.1`、`::1` のいずれかに限定します。外部Host、共有Host、本番相当Hostへ接続しません。
- `DATABASE_URL` は専用の開発用Database、`TEST_DATABASE_URL` は専用のTest用Databaseを指すようにします。二つの値を同一にせず、Database名も別にします。
- 接続値、Password、Credential、Tokenはこの文書、ShellのTrace、Summary、Reportへ記録しません。検証では環境変数名、Database名、Host、Migration結果だけを扱います。
- `npm run db:test:reset` はTest用Databaseを破壊的に再初期化します。実行前に専用の使い捨てDatabaseであることを確認し、対象が不明な場合は停止します。
- Dockerを使う場合も、既に存在する専用Containerだけを対象にします。Image取得やContainer作成を再実行する場合は、対象と破棄方法の承認を再確認し、共有Compose環境の停止やPackage導入は行いません。

## AWOP-01-12への引き渡し条件

次の全条件を満たすまで、Migrationとresetを実行しません。

1. native PostgreSQLまたは既存の専用Local Containerについて、Version、Container名またはService名、Listen Host/Port、起動・停止方法を確認できる。
2. 開発用DatabaseとTest用Databaseを別Databaseとして作成済みで、両方がLocal Hostだけから利用できる。
3. `DATABASE_URL` と `TEST_DATABASE_URL` を実行環境へ設定し、値を出力せずに両方が設定済みであることを確認できる。
4. 二つの環境変数が異なり、`TEST_DATABASE_URL` のHostがLocal Hostであることをreset Guardと接続確認で検証できる。

### 起動と停止

native PostgreSQLの場合は、既にインストールされているVersionのService Managerで対象Serviceだけを起動します。Service名やVersionを推測して起動せず、起動後にListen Host/PortとServer Versionを確認します。検証終了後は、同じ対象Serviceだけを停止します。

既存Docker Containerの場合は、専用Containerであることを確認した後に対象名を明示して起動し、検証終了後に同じ対象だけを停止します。`docker start`/`docker stop` に渡す名前は、確認済みの専用Container名へ置き換えます。`docker compose down`、一括削除、未確認Containerへの操作は行いません。

起動・停止の実行結果は、Version、Local Host/Port、専用Database名だけをSummaryへ記録します。接続値やCredentialは記録しません。

## 実行手順

### 1. Serverと接続先を確認する

まず、提供元の確認Commandまたは既存Containerの読み取り専用Inspectionで、Serverが稼働中であることを確認します。接続先がLocal Host以外なら、以降を実行せずBlockedとして記録します。

`DATABASE_URL` と `TEST_DATABASE_URL` の値は表示せず、環境変数名が設定済みかだけを確認します。次に、各環境変数を使ってDatabase名とServer側のLocal接続先だけを確認します。

```sh
# 値そのものを表示しない。Shell Trace（set -x）は有効にしない。
node -e 'for (const name of ["DATABASE_URL", "TEST_DATABASE_URL"]) console.log(`${name}=${process.env[name] ? "set" : "unset"}`)'

# 次のQueryはDatabase名とServer Addressだけを確認し、URLやCredentialを出力しない。
psql "$DATABASE_URL" -Atqc 'select current_database(), coalesce(inet_server_addr()::text, '\''local'\'');'
psql "$TEST_DATABASE_URL" -Atqc 'select current_database(), coalesce(inet_server_addr()::text, '\''local'\'');'
```

二つのQueryのDatabase名が異なり、Server AddressがLocal接続であることを確認します。Database名または接続先が不明な場合、resetは実行しません。

### 2. SchemaとClientを接続なしで確認する

```sh
npm run db:validate
npm run db:generate
```

### 3. 開発用Databaseへ初期Migrationを適用する

開発用Databaseが専用の空Databaseであることを再確認してから、次を実行します。

```sh
npm run db:migrate
```

このCommandは `prisma/migrations` の履歴を開発用Databaseへ適用します。実行後、Migrationが適用済みでPendingでないことを確認します。開発用Databaseへ `prisma migrate reset` を実行しません。

### 4. Test DatabaseをresetしてMigrationを再適用する

Test用Databaseが開発用Databaseと別の専用Databaseであることを確認した後、次を実行します。

```sh
npm run db:test:reset
RUN_DATABASE_INTEGRATION=1 node --test dist/repository-maintenance/tests/integration/prisma-baseline.test.js
RUN_DATABASE_INTEGRATION=1 node --test dist/repository-maintenance/tests/integration/prisma-table-definitions.test.js dist/repository-maintenance/tests/integration/prisma-test-db-concurrency.test.js
```

`db:test:reset` はTest用Databaseをresetし、既存Migrationを再適用します。Integration Testも明示的なOpt-in時だけDBを初期化します。Test実行後は、Test用DatabaseのMigrationが適用済みであることを確認します。

### 5. Guardの否定ケースを確認する

次のケースは、いずれもDB接続を開始せずに非0終了することを確認します。

| ケース | 期待結果 |
| --- | --- |
| `TEST_DATABASE_URL` 未設定 | 必須設定Errorで停止 |
| `DATABASE_URL` と `TEST_DATABASE_URL` が同一 | 同一Database拒否で停止 |
| `TEST_DATABASE_URL` がLocal Host以外 | 非Local接続拒否で停止 |

Guardが失敗を返さない場合、実DBへ接続せずにBlockedとして報告します。

## Evidenceの記録

実行できた場合は、次の項目だけを `implementation-tasks/summaries/` の専用Summaryへ記録します。

- PostgreSQLのVersion、起動方式、Container名またはService名、Local Host/Port
- 開発用DatabaseとTest用DatabaseのDatabase名が異なること
- `npm run db:migrate` の結果
- `npm run db:test:reset` と明示Opt-in Integration Testの結果
- 未設定・同一・非Local Hostに対するGuardの結果
- 再実行時に必要な確認事項と、検証終了後の停止結果

接続値、Credential、Token、Password、絶対Path、Raw Logは記録しません。Evidenceが一つでも不足する場合は `blocked` または `partial` とし、未確認事項と次のActionを明記します。

## AWOP-01-12 実DBEvidenceの現在状態

Migration tree修正後、専用Container、loopback Port、`awop_dev`/`awop_test` の分離と接続を再確認し、`npm run db:migrate` が `awop_dev` へBaselineとForward Migrationを適用しました。`npm run db:test:reset` は専用 `awop_test` だけをresetし、同じ2件のMigrationを再適用しました。両Databaseの `_prisma_migrations` にBaselineとForward Migrationの適用済み行があることを確認しています。

`RUN_DATABASE_INTEGRATION=1` の業務Table Evidence Testは6件すべて成功し、38業務Table、13件のPartial boundary Index、Project複合参照、重複・必須値・Version・Generationの否定境界を確認しました。並行Transaction TestではExpected Version更新の競合、Unique制約Rollback、Fixture cleanupを確認しています。未設定・同一Database・非Localhost・専用Database名以外のreset Guard否定ケースと、Host loopback経由の両Database接続も確認済みです。Credential、接続値、Raw Logは記録していません。

## 現環境での再開待ち

専用Local PostgreSQLのProvisioningとAWOP-01-12の実DBEvidence取得は完了しました。次のActionはCoordinatorがSummaryと実DB結果をレビューすることです。専用Resourceの停止・再作成・破棄が必要になった場合は、既存Resourceへ影響しないこととCoordinatorの承認を再確認します。
