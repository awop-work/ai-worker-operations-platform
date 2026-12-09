# Local PostgreSQL 開発手順

この手順は、専用PostgreSQLでRust Control Planeの開発用DBを準備するためのものです。結合試験には、開発用DBと分離した使い捨てDBを使います。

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

### 開発用DBのMigration

接続先がloopbackの専用DBであることを確認し、中央リポジトリから実行します。

```sh
make db-migrate
```

`make db-migrate` は接続設定とDB資格情報が同じローカルの `awop_dev` を指すことを確認し、Rust版の `awop-db` で未適用のSQLを実行します。既存の `_prisma_migrations` の履歴とチェックサムを引き継ぎます。適用前後の確認と失敗時の対応は、[Migration・制約・復旧手順](./migration-recovery.md)を参照してください。

### Rust結合試験

`make db-test` は、ローカルに取得済みの固定PostgreSQL 16イメージを使います。ループバックの空きポートで専用コンテナを起動し、tmpfs上に試験用DBを作成します。終了時にコンテナを削除します。開発用Composeの `awop_dev` と `awop_test` は使用しません。

中央リポジトリ `03311bdb` のローカル試験ランチャーは、基本・空・移行失敗用の3種類のDB資格情報を作成します。Control Plane `746520c` の `browser_auth_http` には別の資格情報 `database-scope-stop` を必要とする試験もあるため、この組み合わせで全DB契約を検証するときは、専用DBを用意する [Control PlaneのRust結合試験CI](https://github.com/awop-work/awop-control-plane/blob/746520c3c33217c98f1af234e45312ec38c6ba12/.github/workflows/ci.yml#L327-L386) の構成と結果を参照してください。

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

- 対象Hostは `localhost`、`127.0.0.1`、`::1` に限定します。開発用DBと試験用DBを分離します。
- 既存の専用PostgreSQLを使う場合は、起動・停止前に対象サービスまたはコンテナ、PostgreSQLのバージョン、公開先、専用DB名を確認します。
- 接続値、Password、Credential、TokenはShellのTrace、Summary、Reportへ記録しません。

## Evidenceの記録

PostgreSQLのバージョン、対象の論理DB名、起動方式、実行したMigrationと試験、結果を対象タスクのSummaryに記録します。失敗した場合は、失敗段階、DBへの変更の有無、再開前に確認する項目を記録します。接続値、Credential、絶対Path、Raw Logは記録しません。

## AWOP-01-12の検証記録（2026-08）

専用PostgreSQLで、当時のBaselineと業務TableのMigration 2件を開発DBと試験DBに適用しました。業務Tableの試験6件で38業務Table、13件の部分Index、Project複合参照と制約の否定ケースを確認しました。並行TransactionではExpected Versionの競合、Unique制約違反時のRollback、合成データの削除を確認しました。[業務Tableの検証記録](./table-definition-evidence.md)
