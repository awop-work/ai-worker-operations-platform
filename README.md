# AI Worker Operations Platform

AWOPのシステム要件、Architecture、ADR、実装計画を管理する仕様Repositoryです。Application Runtime Sourceは責務ごとの独立Repositoryへ分離されています。

## Repository構成

- [`ka-akehi/awop-control-plane`](https://github.com/ka-akehi/awop-control-plane): Control Server、HTTP API、Workflow Controller、Domain、Persistence、Prisma、Server側CI
- [`ka-akehi/awop-web`](https://github.com/ka-akehi/awop-web): Browser UI、Browser API Client、Web固有Build / Test / Release
- [`ka-akehi/awop-runner`](https://github.com/ka-akehi/awop-runner): macOS Local Runner、AI CLI、Git / Worktree、Native Bridge、Packaging、Runner Release
- [`ka-akehi/awop-protocol`](https://github.com/ka-akehi/awop-protocol): `common` / `browser-api` / `runner-api` のVersion付きCross-boundary契約

このRepositoryにはApplication Runtime Source、Prisma、Server / RunnerのBuild成果物やRelease Pipelineを置きません。

## 正本

- システム要件: [`requirements/`](requirements/)
- Architecture: [`docs/architecture/system-architecture.md`](docs/architecture/system-architecture.md)
- Repository分離ADR: [`docs/adr/0008-decoupled-application-and-repository-boundaries.md`](docs/adr/0008-decoupled-application-and-repository-boundaries.md)
- 実装計画: [`implementation-plan.md`](implementation-plan.md)
- 実装Task: [`implementation-tasks/`](implementation-tasks/)

## Runtime境界

Production公開Originは`https://awop.app`です。BrowserはReverse Proxy経由でWeb / Control Planeへ接続し、Local Runnerへ直接接続しません。Control PlaneとLocal RunnerはVersion付きProtocolを介してHTTPS / WSSで通信します。

Repository分割はRuntime Process分割を強制しません。Runtime責務とSecurity境界は`requirements/`を正本として維持します。

## ローカル環境の構築

AWOPはWeb、Control Plane、Runner、Protocolの4 Repositoryで構成します。仕様Repositoryのrootで`make`を使い、依存導入、ローカル設定、Database、全Repositoryの検証、画面起動を進めます。

### 前提

- GitHubから4つのRepositoryをcloneできること。npm依存のProtocol commit取得にもGitHub accessが必要です。
- Node.jsとnpmがインストールされていること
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

### 依存とローカル設定

仕様Repositoryのrootで一度実行します。

```sh
make setup
```

`make setup`は4 Repositoryの配置を確認し、全Repositoryの依存を導入してControl PlaneのDatabase Schemaを検証します。あわせて、各Repositoryで必要なローカル環境設定を用意します。仕様RepositoryにはDocker Database用の`.env.postgres.local`、Control Planeには`.env`、`.env.local`と`awop-control-plane/opt/`内のDatabase接続Credentialおよび4種類の異なるHMAC鍵、RunnerにはControl PlaneのローカルURLを指定した`.env.runner.local`を、権限を絞って作成します。WebとProtocolはローカル環境変数を必要としないため、`.env`ファイルを作りません。Runnerの`AWOP_RUNNER_SIGNING_IDENTITY`と`AWOP_NOTARY_PROFILE`はmacOSリリース署名時だけ必要で、通常のローカル開発用設定には含めません。`.env.example`を`.env`へコピー済みでも、`.env.local`や`opt/`など他のローカル設定がまだなければ、その未編集コピーをローカル設定へ置き換えます。元のexampleファイルは変更しません。その他の既存設定は上書きせず検証し、不完全な設定があれば理由を表示して停止します。Control Planeの`.gitignore`に`/opt/`、Runnerの`.gitignore`に`.env*`が含まれていることも確認します。設定値や鍵は画面へ表示しません。Runnerの設定を作ってもRunnerの実行環境は有効になりません。現状のRunner起動は未対応環境として`DISABLED`を返します。

既存設定ではControl Planeの`.env`と`.env.local`をDatabase URLの正本として扱います。`make setup`は`${AWOP_POSTGRES_USER}`のような参照を展開して照合し、`opt/database-url`だけを展開後の`DATABASE_URL`へ同期します。ほかのCredentialや設定値は変更しません。

### Local PostgreSQL

開発用`awop_dev`とTest用`awop_test`を分けて、専用のLocal PostgreSQLを使います。既存Databaseが設定済みの場合、`make setup`は接続設定を検証するだけです。

新しいDocker Databaseが必要な場合は、`make setup`後に静的設定を確認します。

```sh
make db-config
```

初回のImage取得、Container・Volume作成、Port公開には[Local PostgreSQL手順](docs/dev/local-postgresql.md)のProvisioning Gateが必要です。承認を得てから起動し、開発DatabaseへMigrationを適用します。

```sh
make db-up
make db-migrate
```

`make db-up`は既定のContainerまたはVolumeが既に存在すると停止します。既存Resourceを変更・再利用しません。Test Databaseのresetは日常の起動で使わないでください。

Control PlaneのDatabase Integration Testを実行するときは、Test用Databaseだけをresetしてからテストします。

```sh
make db-test
```

このコマンドは`awop_test`だけをresetします。`awop_dev`は変更せず、必要なデータは各Test Fixtureが作成します。画面ログイン用のDemo UserやProjectは作りません。

### 起動

依存導入とDatabase Migrationが済んだら、Control PlaneとWebを同時に起動します。

```sh
make dev
```

Webは<http://127.0.0.1:3000>、Control Planeは`127.0.0.1:3001`で起動します。両方を終了するには`Ctrl+C`を押します。

Runner登録を確認する場合は、Webの公開入口をHTTPSにします。mkcertで作成してOSに信頼登録済みの証明書と秘密鍵を、`~/.local/share/awop/https/localhost.pem`と`localhost-key.pem`へ用意してください。証明書のSANには`localhost`、`127.0.0.1`、`::1`が必要です。秘密鍵は権限を`600`などに絞った通常ファイルにします。

```sh
make local-https
make dev
```

一度設定すると、以後の`make dev`ではWebが<https://127.0.0.1:3000>で起動します。Control Planeの内部ListenはHTTPの`127.0.0.1:3001`です。別の証明書・鍵を使う場合は`npm run local:https -- <certificate-path> <key-path>`を実行します。PathはGit対象外の`.env.https.local`へ保存し、証明書や鍵をRepositoryへコピーしません。Control PlaneとWebの`.env.local`では`APP_BASE_URL`だけを切り替え、Database・HMAC・OAuthなど既存の設定は保持します。設定や証明書が不正な場合は停止し、HTTPへ戻しません。このコマンドは証明書生成、OSへのCA登録、依存導入を行いません。

### 全Repositoryのローカル検証

4 RepositoryのTypeScript検査、Lint、Test、Buildをまとめて実行します。RunnerのIntegration Testも実行します。

```sh
make verify
```

通常のControl Plane TestではDatabase Gate Testを実行しません。Database Gateも確認するときは、先にLocal PostgreSQLを起動・Migrationし、その後`make db-test`を実行してください。Make targetの一覧は`make help`で確認できます。

### ローカルで確認できる範囲

`awop-protocol`はBrowser、Control Plane、Runnerが共有する契約Packageで、起動するServerや個別のCredential設定はありません。`make setup`はProtocol Repository自体もclone済みか確認して依存を導入し、`make verify`で契約Sourceを検証します。各ConsumerはimmutableなProtocol commitを使うため、Protocolの変更をConsumerへ反映するときは各Owner Repositoryの依存commitも更新します。

`awop-runner`は利用者のMac上でTaskを実行する別Runtimeです。コード検証には`make verify`を使います。実運用要件ではRunnerのInstall、Pairing Codeによる登録、macOS Keychain、Repository Binding、Ownerが許可する実行環境の設定が必要です。ただし現状はProduction Hostの接続実装がなく、直接起動は`DISABLED`で終了します。ローカル画面からの実Task実行はまだ確認できません。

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

初回の`make setup`はCredential名を`.env`と`.env.local`へ設定します。すでにローカル設定がある場合、Credential名が省略されていてもControl Planeは既定のファイル名を使います。その後`make db-up`、`make db-migrate`を実行してから`make dev`で起動し、Browserで`http://127.0.0.1:3000/api/auth/github/start`を開きます。GitHubの認可後に空のcallback画面が表示されたら、Browserの「戻る」でアプリへ戻るとログイン状態を確認できます。ローカル用のDemo User／Projectはないため、新規UserにはProjectが自動作成されません。

Runnerの接続実装は[AWOP-05-08](implementation-tasks/05-local-runner/tickets/AWOP-05-08.md)で未完了とされ、[AWOP-05-10-C1](implementation-tasks/05-local-runner/tickets/AWOP-05-10-C1-macos-evidence-runbook.md)でも`production-wire-unavailable`／`DISABLED`が記録されています。OAuthログインと未認証でない画面の確認は可能になりますが、Runner経由のTask実行はまだ確認できません。

Protocol／Runnerの要件と未実装範囲の詳細は[Local Runner要件](requirements/05-local-runner.md)と関連Ticketを参照してください。Databaseの接続先、Credential、Migration、Provisioning Gateは[Local PostgreSQL手順](docs/dev/local-postgresql.md)に記載しています。

## Development Agent Coordination

仕様・Ticketの司令塔はこのRepositoryに維持し、Application実装だけを所有RepositoryへRouteする4-Agent Coordinationを利用できます。

```sh
make setup
make agents
make agents-status
make agents-stop
```

Agent Coordinationには`awop-control-plane`、`awop-web`に加えて`awop-runner`、`awop-protocol`も必要です。4つをこのRepositoryと同じ親Directoryへcloneするのが既定です。別の場所に置く場合は`.agents/coordination/README.md`の環境変数を指定します。Runtime Taskの実装Sourceはこの仕様Repositoryへ戻りません。
