# AI Worker Operations Platform

AWOPの要件・設計・実装計画・チケットと作業記録を管理するリポジトリです。

## Repository構成

- APIとワークフローを管理するRustサーバー [`awop-control-plane`](https://github.com/awop-work/awop-control-plane)
- ブラウザ向けのUI [`awop-web`](https://github.com/awop-work/awop-web)
- macOSでタスクを実行するLocal Runner [`awop-runner`](https://github.com/awop-work/awop-runner)
- Browser・Control Plane・Runner間の通信契約 [`awop-protocol`](https://github.com/awop-work/awop-protocol)
- WebとControl Planeの配布、ローカル開発環境、要件・チケットの文書検査 [`awop-ops`](https://github.com/awop-work/awop-ops)（非公開）

## ドキュメント

- [要件の目次](requirements-draft.md)
- [システム構成とリポジトリ境界](docs/architecture/system-architecture.md)
- [設計判断（ADR）](docs/adr/)
- [実装チケットと進捗の確認先](implementation-tasks/README.md)
- [配布・復旧の手順](docs/dev/release-operations.md)

## ローカル環境の構築

WebとControl Planeの準備・起動・検証には、`awop-ops` の `Makefile` を使います。開発エージェントの起動コマンドはホームから実行します。[開発エージェントの起動手順](#development-agents)

### 前提

- GitHubから下記の5リポジトリをcloneできること。npm依存のProtocol commit取得にもGitHub accessが必要です。
- Node.jsとnpm。対応バージョンは各リポジトリの `package.json` を参照してください。
- `awop-ops` の運用ツールには rustup と Rust 1.99.1、HTTPS 証明書の検査には `openssl` を使用します。
- `make`。新しいLocal PostgreSQLを作る場合はDocker DesktopとDocker Composeも必要です。
- macOSでRunner Native HostもBuildする場合はXcode Command Line Tools（`swiftc`）が必要です。

仕様リポジトリのルートで、まだcloneしていないリポジトリの行を実行してください。すべて同じ親ディレクトリに配置します。

```sh
git clone git@github.com:awop-work/awop-control-plane.git ../awop-control-plane
git clone git@github.com:awop-work/awop-web.git ../awop-web
git clone git@github.com:awop-work/awop-runner.git ../awop-runner
git clone git@github.com:awop-work/awop-protocol.git ../awop-protocol
git clone git@github.com:awop-work/awop-ops.git ../awop-ops
```

### 依存とローカル設定

仕様リポジトリから `awop-ops` に移動し、初回の設定を行います。以降、この章のコマンドは `awop-ops` のルートで実行します。

```sh
cd ../awop-ops
make setup
```

`make setup` は依存を導入し、初回はControl PlaneとRunnerのローカル設定を作成します。既存設定がある場合は内容を検証し、Control PlaneのDB接続先を同期します。 [ローカルDBの設定](docs/dev/local-postgresql.md)

### Local PostgreSQL

開発には専用の `awop_dev` を使います。DBの準備とMigrationの適用は、初回起動の承認条件を含む開発手順に従ってください。 [Local PostgreSQL開発手順](docs/dev/local-postgresql.md)

### 起動

依存導入とDatabase Migrationが済んだら、Control PlaneとWebを同時に起動します。

```sh
make dev
```

WebはNext.jsで<http://127.0.0.1:3000>に、Control PlaneはRustで`127.0.0.1:3001`に起動します。`make dev-control-plane` でControl Planeだけを起動できます。既存のローカルDBと認証設定を使い、初回はCargoがControl Planeをビルドします。両方を終了するには`Ctrl+C`を押します。

Runner登録を確認する場合は、Webの公開入口をHTTPSにします。mkcertで作成してOSに信頼登録済みの証明書と秘密鍵を、`~/.local/share/awop/https/localhost.pem`と`localhost-key.pem`へ用意してください。証明書のSANには`localhost`、`127.0.0.1`、`::1`が必要です。秘密鍵は権限を`600`などに絞った通常ファイルにします。

```sh
make local-https
make dev
```

設定後、`make dev` はWebを <https://127.0.0.1:3000> で起動します。別の証明書と鍵を指定する場合は `npm run local:https -- <certificate-path> <key-path>` を使います。

### ローカルの標準検証

ProtocolとRunnerのRust整形・Clippy・テスト・ビルド、ProtocolのTypeScript型検査とテスト、Control PlaneとWebの標準チェックを実行します。

```sh
make verify
```

実DBを使うControl Planeの結合試験は `make db-test` で実行します。Make targetの一覧は `make help` で確認できます。 [Rust結合試験](docs/dev/local-postgresql.md#rust結合試験)

### ローカルでのログイン

Control PlaneはGitHub OAuthでログインします。ローカル画面から試すには、GitHub OAuth Appを一つ作ってください。Homepage URLとAuthorization callback URLには次の値を登録します。

| 設定 | 値 |
|---|---|
| Homepage URL | `http://127.0.0.1:3000` |
| Authorization callback URL | `http://127.0.0.1:3000/api/auth/github/callback` |

HTTPS設定時はHomepage URLを`https://127.0.0.1:3000`、Authorization callback URLを`https://127.0.0.1:3000/api/auth/github/callback`に変更します。ログイン開始URLも`https://127.0.0.1:3000/api/auth/github/start`を使います。OAuth Appの変更は手動で行います。

Client ID／Secretを発行したら、`awop-ops` のルートで次を実行してCredentialへ保存します。Client Secretは入力中に表示されず、既存ファイルがある場合は上書きしません。

```sh
make oauth-config
```

起動後、Webと同じオリジンの `/api/auth/github/start` を開きます。GitHubで認可すると `/projects` に移動します。新規ユーザーはProjectを作成するか、既存Projectから招待を受けてください。

Runnerの登録は、HTTPSを設定した後に署名済みアプリから行います。 [Local Runner要件](requirements/05-local-runner.md)

## Development Agents

開発Agentは共通基盤 `~/dev-agent-platform` から起動します。要件・正式Ticket・プロジェクト固有のSkillとWorkflowはこのRepositoryで管理します。

```sh
cd ~
make awop codex
# Claudeを使う場合
make awop claude
make awop status
make awop stop
```

作業内容に応じたルールは[共通Workflow](.agents/skills/README.md)を参照してください。Applicationの実装Sourceは所有Repositoryで管理します。
