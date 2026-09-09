# AI Worker Operations Platform

共有型AI開発オーケストレーション基盤の実装Repositoryです。現在はAWOP-01-01の開発基盤、PostgreSQL・Prisma基盤、初期業務Schemaを用意しています。

## 必要な環境

- Node.js 24.14.0
- npm 11.9.0

Node.jsの版は`.nvmrc`、npmの版は`package.json`に固定しています。

## Setupと検証

```sh
npm ci
cp .env.example .env.local
cp .env.example .env
cp .env.runner.example .env.runner.local
npm run check
```

`npm run check`はArchitecture境界、File Size、Lint、Protocol / Web / Local Runnerを含む型検査、Unit Test、Web Buildを順に実行します。Unit TestのためにLocal RunnerもBuildします。

Architecture境界だけを確認する場合は次を実行します。

```sh
npm run check:architecture
```

Protocol Packageだけを検査・Buildする場合は次を実行します。

```sh
npm run typecheck:protocol
npm run build:protocol
```

Local Runner Packageだけを検査・Buildする場合は次を実行します。

```sh
npm run typecheck:runner
npm run build:runner
```

## ローカル起動

Control Serverを起動します。

```sh
npm run dev
```

別TerminalでLocal Runnerの起動確認を行います。

```sh
npm run build:runner
npm run start:runner
```

Local Runnerは設定を検査してHealth情報を出力した後に終了します。Runnerの常駐処理、通信、Operation Journalは後続チケットで実装します。

## 配置

Repository rootはnpm workspacesとして`@awop/protocol`と`@awop/runner`を管理します。現在の物理配置は次の通りです。

- `src/awop-protocol`: `@awop/protocol` workspace。Browser / Control Plane / Local Runner間の通信契約を所有する
- `src/app`: Next.jsによるWeb Entry（UI / HTTP API Route）
- `src/auth`: Control Planeの認証境界
- `src/control-server`: Control PlaneのServer側処理
- `src/local-runner`: `@awop/runner` workspace。macOS Local RunnerのSource、Node build、native Keychain bridgeを所有する
- `src/shared`: Applicationに依存しない副作用のない共通処理。RunnerからのImportは禁止する
- `tests/unit`: Node.js標準Test RunnerによるUnit Test
- `tests/fixtures`: 後続試験で使う合成Fixtureの配置先

Component間の依存方向は`config/architecture-boundaries.json`で定義し、CIで越境Importを拒否します。`awop-protocol`はWeb / Control Plane / Runner実装へ依存できません。RunnerはControl Plane / Web Entry / `src/shared`へ直接依存せず、Cross-boundary依存は`@awop/protocol`だけです。Control PlaneはRunner実装へ直接依存しません。

Protocolの現行Package境界は[`src/awop-protocol/README.md`](src/awop-protocol/README.md)、Runnerの現行Package境界と物理Repository移設条件は[`src/local-runner/README.md`](src/local-runner/README.md)を参照してください。Runtime構成、`awop-protocol`の位置付け、推奨Repository構成、最終構成、移行順は[`docs/architecture/system-architecture.md`](docs/architecture/system-architecture.md)を参照してください。

初期境界の履歴は[`docs/adr/0001-repository-and-process-boundaries.md`](docs/adr/0001-repository-and-process-boundaries.md)、疎結合化の後続決定は[`docs/adr/0008-decoupled-application-and-repository-boundaries.md`](docs/adr/0008-decoupled-application-and-repository-boundaries.md)に記録しています。

## ローカル設定

Web用の`.env.local`とLocal Runner用の`.env.runner.local`を分け、Commitしません。RunnerへControl Server側の設定をまとめて渡さないためです。例にはSecretを含めないでください。設定Errorは項目名だけを示し、入力値は出力しません。

## PostgreSQLとPrisma

PostgreSQLの接続先は`DATABASE_URL`で指定します。`.env.example`の値は形式を示すPlaceholderだけなので、接続前に自分のローカル環境の値へ置き換えてください。外部DBへ接続する設定はこの開発手順の対象外です。

`prisma/schema.prisma`はPostgreSQL Datasource、Client生成設定、初期業務Table 38件を定義します。空のBaselineを維持し、業務Tableと13件のPartial boundary IndexをForward Migrationで追跡します。初期化は次の順で実行します。

```sh
npm run db:validate
npm run db:generate
npm run db:migrate
```

`db:migrate`は専用の開発用DatabaseへBaselineとForward Migrationを順番に適用するCommandです。Test DBを初期化するときは、開発DBと別のloopback上の`awop_test`へ`TEST_DATABASE_URL`を設定してから`npm run db:test:reset`を実行します。Reset GuardはProtocol、loopback Host、port、Database名を正規化して`DATABASE_URL`との同一性を確認し、専用の`awop_test`以外をDB接続前に拒否します。

Test Fixtureは合成データだけを対象にし、DB接続値、Credential、Token、Private RepositoryのCodeやLogを保存しません。DBを使うIntegration Testは、明示的に`RUN_DATABASE_INTEGRATION=1`を指定した場合だけTest DBを初期化します。
