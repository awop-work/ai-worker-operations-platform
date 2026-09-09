# AI Worker Operations Platform

共有型AI開発オーケストレーション基盤のControl Plane / Web実装Repositoryです。Local Runnerは独立Repository [`ka-akehi/awop-runner`](https://github.com/ka-akehi/awop-runner) へ分離されています。

## 必要な環境

- Node.js 24.14.0
- npm 11.9.0

Node.jsの版は`.nvmrc`、npmの版は`package.json`に固定しています。

## Setupと検証

```sh
npm ci
cp .env.example .env.local
cp .env.example .env
npm run check
```

`npm run check`はArchitecture境界、File Size、Lint、Protocol / Web / Control Planeの型検査、Unit Test、Web Buildを順に実行します。Local RunnerのBuild / Test / Releaseは`awop-runner` RepositoryのCIで実行します。

Architecture境界だけを確認する場合は次を実行します。

```sh
npm run check:architecture
```

Protocol Packageだけを検査・Buildする場合は次を実行します。

```sh
npm run typecheck:protocol
npm run build:protocol
```

## ローカル起動

Control Serverを起動します。

```sh
npm run dev
```

Local Runnerの開発・起動・配布確認は[`ka-akehi/awop-runner`](https://github.com/ka-akehi/awop-runner)で行います。このRepositoryからRunner Sourceを直接起動しません。

## 配置

Repository rootのnpm workspaceは、移行中のProtocol Package `@awop/protocol`だけを管理します。現在の物理配置は次の通りです。

- `src/awop-protocol`: `@awop/protocol` workspace。Browser / Control Plane / Local Runner間の通信契約を所有する。独立Repository [`ka-akehi/awop-protocol`](https://github.com/ka-akehi/awop-protocol) と同じ契約境界を維持する
- `src/app`: Next.jsによるWeb Entry（UI / HTTP API Route）
- `src/auth`: Control Planeの認証境界
- `src/control-server`: Control PlaneのServer側処理
- `src/shared`: Applicationに依存しない副作用のない共通処理
- `tests/unit`: Node.js標準Test RunnerによるUnit Test
- `tests/integration`: Control Plane / Persistence / Contract境界のIntegration Test
- `tests/fixtures`: 合成Fixtureの配置先

Local RunnerのSource、native bridge、packaging、package-lock、CI / Release Pipelineは`awop-runner`が所有します。このRepositoryのControl Plane / Web SourceからRunner実装を直接Importしません。Runnerとの通信は`@awop/protocol`で定義したVersion付き契約とHTTP / WSS境界を使用します。

Component間の依存方向は`config/architecture-boundaries.json`で定義し、CIで越境Importを拒否します。`awop-protocol`はWeb / Control Plane実装へ依存できません。Control Planeは外部のRunner実装へSource依存を持ちません。

Protocolの現行Package境界は[`src/awop-protocol/README.md`](src/awop-protocol/README.md)を参照してください。Runtime構成、Repository境界、最終構成、移行順は[`docs/architecture/system-architecture.md`](docs/architecture/system-architecture.md)を参照してください。

初期境界の履歴は[`docs/adr/0001-repository-and-process-boundaries.md`](docs/adr/0001-repository-and-process-boundaries.md)、疎結合化の後続決定は[`docs/adr/0008-decoupled-application-and-repository-boundaries.md`](docs/adr/0008-decoupled-application-and-repository-boundaries.md)に記録しています。

## ローカル設定

Web / Control Plane用の`.env.local`と`.env`はCommitしません。例にはSecretを含めないでください。設定Errorは項目名だけを示し、入力値は出力しません。

Runner固有設定は`awop-runner` Repository側で管理し、Control Server側の設定をまとめてRunnerへ渡しません。

## PostgreSQLとPrisma

PostgreSQLの接続先は`DATABASE_URL`で指定します。`.env.example`の値は形式を示すPlaceholderだけなので、接続前に自分のローカル環境の値へ置き換えてください。外部DBへ接続する設定はこの開発手順の対象外です。

`prisma/schema.prisma`はPostgreSQL Datasource、Client生成設定、初期業務Tableを定義します。初期化は次の順で実行します。

```sh
npm run db:validate
npm run db:generate
npm run db:migrate
```

`db:migrate`は専用の開発用DatabaseへMigrationを順番に適用するCommandです。Test DBを初期化するときは、開発DBと別のloopback上の`awop_test`へ`TEST_DATABASE_URL`を設定してから`npm run db:test:reset`を実行します。Reset GuardはProtocol、loopback Host、port、Database名を正規化して`DATABASE_URL`との同一性を確認し、専用の`awop_test`以外をDB接続前に拒否します。

Test Fixtureは合成データだけを対象にし、DB接続値、Credential、Token、Private RepositoryのCodeやLogを保存しません。DBを使うIntegration Testは、明示的に`RUN_DATABASE_INTEGRATION=1`を指定した場合だけTest DBを初期化します。
