# Local PostgreSQL 開発手順

この手順は、専用PostgreSQLでRust Control Planeの開発用DBを準備するためのものです。以下のコマンドは `awop-ops` のルートで実行します。結合試験には、開発用DBと分離した使い捨てDBを使います。

## Repositoryで再現するCompose定義

`docker-compose.local-postgres.yml` は、開発用の専用PostgreSQLを新しい環境に作成するための定義です。

- Service: `postgres`
- Image: `postgres:16-alpine`, pinned to the approved digest `sha256:cf78e76683b9ca8c5733cbbdce6c9262b45b6767934dd0a95e671f9a0fc20685`
- Container: `awop-local-postgres`
- Named volume: `awop-local-postgres-data`
- Development database: `awop_dev`（`POSTGRES_DB`）
- Test database: `awop_test`（初回Volume初期化時に `docker/postgres/init/01-create-test-database.sql` が作成）
- Host公開: `127.0.0.1:5432` だけ
- Healthcheck: Container内の `pg_isready` で `awop_dev` のReady状態を確認

Compose定義にはUser／Passwordの値を含めず、`AWOP_POSTGRES_USER` と `AWOP_POSTGRES_PASSWORD` をローカルSecretとして設定します。値はGit管理対象のファイル、`.env.example`、Summary、Report、Shell Traceへ保存しません。`POSTGRES_PASSWORD` は公式Imageの初回初期化に必要なため、未設定のまま起動しないようCompose側で必須変数にしています。

既存のControl Plane設定がない場合、`make setup` は権限を `600` に絞った `.env.postgres.local` を作成します。既存設定がある場合は `.env` と `.env.local` の `DATABASE_URL` を照合し、展開した値を `opt/database-url` に同期します。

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

完全な `docker inspect` には環境変数が含まれるため、確認には上記の出力形式を使います。既存の環境に対するこのCompose定義の確認は、静的検証までにとどめます。専用環境を新設する場合は、既存環境と別の名前・ボリューム・ポートを選びます。 [Provisioning Gate](#awop-01-13-provisioning-gate)

### Compose静的検証

```sh
make db-config
```

Composeの静的検証です。設定値の表示やコンテナの起動をせずに確認できます。

### 新しい専用環境の初回起動

[Provisioning Gate](#awop-01-13-provisioning-gate)を満たしたら次を実行します。

```sh
make db-up
```

`make db-up` はローカルDockerソケットを必要とします。既定のコンテナ、ボリューム、ポートが使用中、またはカスタム値を指定した場合は停止します。カスタム構成は、対象を確認した専用手順で作成します。

公式Imageの初回Volume初期化時だけ `01-create-test-database.sql` が実行され、`awop_test` が `awop_dev` と別Databaseとして作成されます。既存Volumeでは初期化Scriptは再実行されないため、既存Databaseを破壊的に作り直しません。

起動後は `docker compose --env-file .env.postgres.local -f docker-compose.local-postgres.yml ps` と値を含まない `docker inspect`／`docker port`、Container内のDatabase名確認でHealthcheck、専用Volume、loopback Bind、`awop_dev`／`awop_test`の分離を確認します。初回に`make setup`が作成したControl Planeの`.env`、`.env.local`、`opt/database-url`は、Compose用設定と同じ接続先を使います。接続先を手動で変更した場合は、3か所で開発・Test DatabaseとCredentialを一致させ、`make setup`で再検証します。秘密値をRepositoryへ追加しません。

### 開発用DBのMigration

接続先がloopbackの専用DBであることを確認し、`awop-ops` から実行します。

```sh
make db-migrate
```

`make db-migrate` は接続設定とDB資格情報が同じローカルの `awop_dev` を指すことを確認し、Rust版の `awop-db` で未適用のSQLを実行します。既存の `_prisma_migrations` の履歴とチェックサムを引き継ぎます。適用前後の確認と失敗時の対応は、[Migration・制約・復旧手順](../../operations/recovery/migration-recovery.md)を参照してください。

### Rust結合試験

`make db-test` は、ローカルに取得済みの固定PostgreSQL 16イメージを使います。ループバックの空きポートで専用コンテナを起動し、tmpfs上に試験用DBを作成します。終了時にコンテナを削除します。開発用Composeの `awop_dev` と `awop_test` は使用しません。

ローカルの試験ランチャーは、基本・空・移行失敗用の3種類のDB資格情報を用意します。これらと別の専用DBを使う結合試験は、検証対象のControl Planeリビジョンの `.github/workflows/ci.yml` で試験環境を確認してください。

### 停止・再作成・破棄

既存の承認済みResourceに対してこのCompose定義を適用する場合は、状態変更を行わずCoordinatorへ返します。新しい専用環境の停止・再作成・破棄が別途承認された場合でも、対象Serviceだけを明示し、共有Compose環境、未確認Container、Volume、一括Pruneへ範囲を広げません。`docker compose down -v`、`docker volume rm`、`docker system prune` は使用しません。

## AWOP-01-13 Provisioning Gate

Imageの取得、コンテナ・ボリュームの作成、ポート公開、既存環境の状態変更にはユーザーの明示承認が必要です。Coordinatorは対象、影響、破棄方法を確認します。既定構成のImage digest、コンテナ、ボリューム、ポートは上記のCompose定義を使います。既存のDBや共有ボリュームには操作を広げません。破棄前には結果の記録と破棄の承認を確認します。

## 安全境界

- 対象Hostは `localhost`、`127.0.0.1`、`::1` に限定します。開発用DBと試験用DBを分離します。
- 既存の専用PostgreSQLを使う場合は、起動・停止前に対象サービスまたはコンテナ、PostgreSQLのバージョン、公開先、専用DB名を確認します。
- 接続値、Password、Credential、TokenはShellのTrace、Summary、Reportへ記録しません。

## Evidenceの記録

PostgreSQLのバージョン、対象の論理DB名、起動方式、実行したMigrationと試験、結果を対象タスクのSummaryに記録します。失敗した場合は、失敗段階、DBへの変更の有無、再開前に確認する項目を記録します。接続値、Credential、絶対Path、Raw Logは記録しません。

## AWOP-01-12の検証記録（2026-08）

専用PostgreSQLで、当時のBaselineと業務TableのMigration 2件を開発DBと試験DBに適用しました。業務Tableの試験6件で38業務Table、13件の部分Index、Project複合参照と制約の否定ケースを確認しました。並行TransactionではExpected Versionの競合、Unique制約違反時のRollback、合成データの削除を確認しました。[業務Tableの検証記録](../../detailed-design/database/table-definition-evidence.md)
