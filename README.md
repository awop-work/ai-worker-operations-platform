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

`npm run check`はLint、WebとLocal Runnerの型検査、Unit Test、Web Buildを順に実行します。Unit TestのためにLocal RunnerもBuildします。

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

## 開発用Agent Coordination

複数Coding AgentでこのRepositoryを開発するときは、`.agents/coordination/`の開発専用Protocolを使います。本番製品のTask/Execution仕様とは別です。

既定のClassic modeは、Coordinator 1体と固定Worker host 3体をWezTermで起動し、Taskごとに`codex exec`を実行します。

```sh
npm run agents -- start
npm run agents -- status
npm run agents -- stop
```

Codex Native Subagentsを使うpilot modeも選択できます。

```sh
npm run agents -- start-native
```

Native modeでもAWOP側のTask lifecycle、Risk/Complexity routing、依存関係、`write_scope`排他、Report、CoordinatorによるAcceptance判定を維持します。Native AgentにはCoordinatorの会話履歴をforkせず、Taskごとに`fork_turns="none"`で明示Contextを渡します。

Native Subagentsは同じworking directoryを共有し、利用中のCodex CLIのNative機能にもversion依存があるため、Classic modeは削除せずTask単位のfallbackとして維持します。詳細は[`.agents/coordination/native-subagents.md`](.agents/coordination/native-subagents.md)を参照してください。

## 配置

- `src/app`: Next.jsによるWeb入口
- `src/control-server`: Control ServerのServer側処理
- `src/local-runner`: macOS Local Runnerの独立したBuild対象
- `src/shared`: Control ServerとLocal Runnerが共有する型と副作用のない処理
- `tests/unit`: Node.js標準Test RunnerによるUnit Test
- `tests/fixtures`: 後続試験で使う合成Fixtureの配置先

Process境界の前提は[`docs/adr/0001-repository-and-process-boundaries.md`](docs/adr/0001-repository-and-process-boundaries.md)に記録しています。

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
