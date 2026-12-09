# AI Worker Operations Platform

AWOPのシステム要件、Architecture、ADR、実装計画を管理する仕様Repositoryです。Application Runtime Sourceは責務ごとの独立Repositoryへ分離されています。

## Repository構成

- Rust Control PlaneのHTTP API、認証、Workflow Controller、PostgreSQLの接続・トランザクション・SQL Migration、アプリケーションの結合CIを管理します。 [`awop-work/awop-control-plane`](https://github.com/awop-work/awop-control-plane)
- Browser UIとBrowser API Client、Webのビルド・テスト・リリースを管理します。 [`awop-work/awop-web`](https://github.com/awop-work/awop-web)
- macOS Local RunnerのRust実装、AI CLIとGit／Worktreeの連携、Native Bridge、パッケージングとリリースを管理します。 [`awop-work/awop-runner`](https://github.com/awop-work/awop-runner)
- `common`、`browser-api`、`runner-api` のバージョン付き公開契約を管理します。 [`awop-work/awop-protocol`](https://github.com/awop-work/awop-protocol)

Control Planeがビルド時に取り込む業務ライブラリは、次の非公開リポジトリでソースと単独CIを管理します。

- `awop-project-access` はProject、メンバーシップ、権限、招待、Runner Bindingを担当します。
- `awop-repository-map` はRepository Mapの版管理、解析の下書き、Baselineと増分Mapの公開を担当します。
- `awop-workflow` はRequest、Task Plan、Task受領から結果確定までの業務処理を担当します。

このリポジトリは仕様とローカル運用ツール、WebとControl Planeの配布ワークフローを管理します。Runnerの配布はRunnerリポジトリが管理します。

## 正本

- システム要件: [`requirements/`](requirements/)
- Architecture: [`docs/architecture/system-architecture.md`](docs/architecture/system-architecture.md)
- Repository分離ADR: [`docs/adr/0008-decoupled-application-and-repository-boundaries.md`](docs/adr/0008-decoupled-application-and-repository-boundaries.md)
- Control Planeのライブラリと永続化の責務はADR 0009に記録しています。 [ADR 0009](docs/adr/0009-control-plane-crate-ownership.md)
- 実装計画: [`implementation-plan.md`](implementation-plan.md)
- 実装Task: [`implementation-tasks/`](implementation-tasks/)

## Runtime境界

Production公開Originは`https://awop.app`です。BrowserはReverse Proxy経由でWeb / Control Planeへ接続し、Local Runnerへ直接接続しません。Control PlaneとLocal RunnerはVersion付きProtocolを介してHTTPS / WSSで通信します。

Repository分割はRuntime Process分割を強制しません。Runtime責務とSecurity境界は`requirements/`を正本として維持します。

## ローカル環境の構築

標準のローカル開発では、仕様リポジトリと同じ親ディレクトリにWeb、Control Plane、Runner、Protocolを配置します。仕様リポジトリのルートで`make`を使い、依存の導入、ローカル設定、DBの準備、検証、起動を行います。

### 前提

- GitHubから4つのRepositoryをcloneできること。npm依存のProtocol commit取得にもGitHub accessが必要です。
- Node.jsとnpmがインストールされていること
- 中央の運用ツールには rustup と Rust 1.99.1、HTTPS 証明書の検査には `openssl` を使用します。
- `make`。新しいLocal PostgreSQLを作る場合はDocker DesktopとDocker Composeも必要です。
- macOSでRunner Native HostもBuildする場合はXcode Command Line Tools（`swiftc`）が必要です。

Node.js／npmの特定Versionは固定しません。各Repositoryの`package.json`には動作対象の範囲があります。範囲外ではnpmが警告したり、個別のBuild／Testが失敗する場合がありますが、`make setup`はVersionだけを理由に停止しません。

このRepositoryのrootで、次の4 Repositoryを同じ親Directoryへcloneしてください。

```text
awop/
├── ai-worker-operations-platform/
├── awop-control-plane/
├── awop-web/
├── awop-runner/
└── awop-protocol/
```

まだcloneしていないRepositoryについて、rootで該当する行を実行してください。

```sh
git clone git@github.com:awop-work/awop-control-plane.git ../awop-control-plane
git clone git@github.com:awop-work/awop-web.git ../awop-web
git clone git@github.com:awop-work/awop-runner.git ../awop-runner
git clone git@github.com:awop-work/awop-protocol.git ../awop-protocol
```

業務ライブラリを開発する場合は、対象の非公開リポジトリも個別にcloneします。Control Planeの標準ビルドでは、固定リビジョンから生成した同梱のCargoスナップショットを使います。 [ライブラリの版管理とCI](docs/adr/0009-control-plane-crate-ownership.md#独立ライブラリの版管理とci)

### 依存とローカル設定

仕様Repositoryのrootで一度実行します。

```sh
make setup
```

`make setup`は4 Repositoryの配置を確認し、Protocol・Control Plane・RunnerのCargo依存と、Web・Protocol・Runner・中央ツールのnpm依存を導入します。あわせて、各Repositoryで必要なローカル環境設定を用意します。仕様RepositoryにはDocker Database用の`.env.postgres.local`、Control Planeには`.env`、`.env.local`と`awop-control-plane/opt/`内のDatabase接続Credentialおよび4種類の異なるHMAC鍵、RunnerにはControl PlaneのローカルURLを指定した`.env.runner.local`を、権限を絞って作成します。WebとProtocolはローカル環境変数を必要としないため、`.env`ファイルを作りません。Runnerの`AWOP_RUNNER_SIGNING_IDENTITY`と`AWOP_NOTARY_PROFILE`はmacOSリリース署名時だけ必要で、通常のローカル開発用設定には含めません。`.env.example`を`.env`へコピー済みでも、`.env.local`や`opt/`など他のローカル設定がまだなければ、その未編集コピーをローカル設定へ置き換えます。元のexampleファイルは変更しません。その他の既存設定は上書きせず検証し、不完全な設定があれば理由を表示して停止します。Control Planeの`.gitignore`に`/opt/`、Runnerの`.gitignore`に`.env*`が含まれていることも確認します。設定値や鍵は画面へ表示しません。Runnerの登録とリポジトリごとの実行許可は、設定ファイル作成後に署名済みアプリで行います。

既存設定ではControl Planeの`.env`と`.env.local`をDatabase URLの正本として扱います。`make setup`は`${AWOP_POSTGRES_USER}`のような参照を展開して照合し、`opt/database-url`だけを展開後の`DATABASE_URL`へ同期します。ほかのCredentialや設定値は変更しません。

### Local PostgreSQL

専用のLocal PostgreSQLで開発用の `awop_dev` を使います。初回のCompose起動では別の `awop_test` も作成されます。Rust版のDB結合試験は開発用Composeとは別の使い捨てDBで行います。

新しいDocker Databaseが必要な場合は、`make setup`後に静的設定を確認します。

```sh
make db-config
```

初回のImage取得、Container・Volume作成、Port公開には[Local PostgreSQL手順](docs/dev/local-postgresql.md)のProvisioning Gateが必要です。承認を得てから起動し、開発DatabaseへMigrationを適用します。

```sh
make db-up
make db-migrate
```

`make db-up` は既定のコンテナまたはボリュームがすでにあると停止します。

Rust版のDB結合試験に使う `make db-test` の実行条件と対象は、[Local PostgreSQL 開発手順のRust結合試験](docs/dev/local-postgresql.md#rust結合試験)を参照してください。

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

一度設定すると、以後の`make dev`ではWebが<https://127.0.0.1:3000>で起動します。Control Planeの内部ListenはHTTPの`127.0.0.1:3001`です。別の証明書・鍵を使う場合は`npm run local:https -- <certificate-path> <key-path>`を実行します。PathはGit対象外の`.env.https.local`へ保存し、証明書や鍵をRepositoryへコピーしません。Control PlaneとWebの`.env.local`では`APP_BASE_URL`だけを切り替え、Database・HMAC・OAuthなど既存の設定は保持します。設定や証明書が不正な場合は停止し、HTTPへ戻しません。このコマンドは証明書生成、OSへのCA登録、依存導入を行いません。

### ローカルの標準検証

ProtocolとRunnerのRust整形・Clippy・テスト・ビルド、ProtocolのTypeScript型検査とテスト、Control PlaneとWebの標準チェックを実行します。

```sh
make verify
```

実DBを使うControl PlaneのHTTP・認証・移行試験は、別途 `make db-test` で実行します。業務ライブラリの単体テストは、各ライブラリのルートで `cargo test --locked` を実行します。Make targetの一覧は`make help`で確認できます。

### ローカルで確認できる範囲

`awop-protocol`はBrowser、Control Plane、Runnerが共有する契約Packageで、起動するServerや個別のCredential設定はありません。`make setup`はProtocol Repository自体もclone済みか確認して依存を導入し、`make verify`で契約Sourceを検証します。各ConsumerはimmutableなProtocol commitを使うため、Protocolの変更をConsumerへ反映するときは各Owner Repositoryの依存commitも更新します。

`awop-runner`は利用者のMac上でTaskを実行する別Runtimeです。コード検証には`make verify`を使います。実運用要件ではRunnerのInstall、Pairing Codeによる登録、macOS Keychain、Repository Binding、Ownerが許可する実行環境の設定が必要です。署名済みRust Runnerでは、HTTPS経由の登録・接続と、連携したリポジトリのタスク一覧取得をStagingで確認しています。

Control PlaneはGitHub OAuthでログインします。ローカル画面から試すには、GitHub OAuth Appを一つ作ってください。Homepage URLとAuthorization callback URLには次の値を登録します。

| 設定 | 値 |
|---|---|
| Homepage URL | `http://127.0.0.1:3000` |
| Authorization callback URL | `http://127.0.0.1:3000/api/auth/github/callback` |

HTTPS設定時はHomepage URLを`https://127.0.0.1:3000`、Authorization callback URLを`https://127.0.0.1:3000/api/auth/github/callback`に変更します。ログイン開始URLも`https://127.0.0.1:3000/api/auth/github/start`を使います。OAuth Appの変更は手動で行います。

Client ID／Secretを発行したら、仕様Repositoryのrootで次を実行してCredentialへ保存します。Client Secretは入力中に表示されず、既存ファイルがある場合は上書きしません。

```sh
make oauth-config
```

初回の`make setup`はCredential名を`.env`と`.env.local`へ設定します。すでにローカル設定がある場合、Credential名が省略されていてもControl Planeは既定のファイル名を使います。その後`make db-up`、`make db-migrate`を実行してから`make dev`で起動し、Browserで`http://127.0.0.1:3000/api/auth/github/start`を開きます。GitHubで認可すると、Control Planeはセッションを発行して `/projects` へリダイレクトします。ローカル用のDemo User／Projectはないため、新規UserにはProjectが自動作成されません。

固定の合成Taskを実行するには、試験用VMと対応するWorktreeを準備します。通常起動ではこの試験用VMを有効にしません。[Installed Runnerの試験専用VM接続](implementation-tasks/05-local-runner/tickets/AWOP-05-11-C6-R12-installed-service-test-vm-bridge.md)

Protocol／Runnerの要件と未実装範囲の詳細は[Local Runner要件](requirements/05-local-runner.md)と関連Ticketを参照してください。Databaseの接続先、Credential、Migration、Provisioning Gateは[Local PostgreSQL手順](docs/dev/local-postgresql.md)に記載しています。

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
