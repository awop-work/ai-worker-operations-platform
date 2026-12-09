# AWOP システム構成とRepository境界

この文書はAWOPのRuntime構成と、物理Repository分離後の責務境界を定義する。要件の正本は`requirements/`であり、特に`requirements/01-overview.md`、`requirements/05-local-runner.md`、`requirements/10-deployment-and-quality.md`を満たすことを前提とする。

## 1. Runtime境界

```mermaid
flowchart TB
    User["User"] --> Browser["Browser"]
    Browser -->|HTTPS| Proxy["Caddy / awop.app"]
    Proxy -->|UI / assets| Web["awop-web\nNext.js Browser UI"]
    Proxy -->|same-origin /api/*| Control["awop-control-plane\nHTTP API / Workflow Controller"]
    Control --> DB[(PostgreSQL)]
    Control --> Artifact[(Artifact Storage)]
    Control <-->|HTTPS / WSS\nVersioned Protocol| Runner["awop-runner"]
    Runner --> GitHub["GitHub"]
    Runner --> Provider["AI Provider"]
```

BrowserはLocal Runnerへ直接接続しない。Local RunnerはControl PlaneのDBへ直接アクセスしない。Productionの公開Originは`https://awop.app`を維持する。物理Repository分離後のProductionでは、CaddyがUI / asset Routeを`awop-web`へ、`/api` / `/api/*`を`awop-control-plane`へ振り分け、Browserからは同一Originとして見える。Control Planeの内部Listen PortはBrowserへ直接公開しない。

Web ChatからのRequest会話はControl Planeを介してRequesterのLocal Runner上のSupervisorへ渡す。Local RunnerのAI CLIから開始した会話と作業計画の相談は、Runner向けAPIを介してControl Planeの認可と永続状態へ接続する。どちらの入口でもRunnerからDBへ直接書き込まない。

## 2. 物理Repository境界

### `awop-control-plane`

所有するもの:

- Browser / Runner向けHTTP / WSS Server Adapter
- Authentication / Session
- Workflow Controllerと、業務ライブラリを組み合わせるユースケース
- Artifact、Audit、Backup / Restore、画面表示用の読み取り
- PostgreSQLの接続プール、SQL Migration、複数の業務領域をまたぐトランザクション
- Server側Build、HTTPと専用PostgreSQLを使う結合テスト、配布ビルドのCI

Browser UIやLocal Runner実装をSource Importしない。

### Control Planeの業務ライブラリ

| リポジトリ | 所有する業務処理 |
| --- | --- |
| `awop-project-access` | Project、Membership、Role / Permission、招待、RepositoryとRunnerのBinding |
| `awop-repository-map` | Mapの版管理、解析の下書き、Baselineと増分Mapの公開 |
| `awop-workflow` | Request、Task Plan、Task受領、競合判定、Human Gate、実行結果の確定 |

各ライブラリは非公開リポジトリでRust API、担当領域の永続化処理、単体テストを管理する。本体と同じプロセス内で動き、呼び出し元から渡されたPostgreSQLのトランザクションを使う。Control Planeは `Cargo.toml` と `Cargo.lock` でGitリビジョンを固定し、ビルド時は `.cargo/config.toml` を通じて `vendor/` の生成スナップショットを使う。 [永続化の責務と版管理](../adr/0009-control-plane-crate-ownership.md)

### `awop-web`

所有するもの:

- Next.js Browser UI
- Browser API Client
- Web固有Build / Test / Release

Control Plane内部Source、Prisma、DB Credential、Runner Sourceを持たない。Browser API Clientは公開Originの`/api/*`を利用し、CaddyがControl PlaneへRouteする。

### `awop-runner`

所有するもの:

- macOS Local Runner
- Supervisor / Worker / AI CLI
- Git / Worktree / Test / Build
- Keychain / local path / checkpoint
- Native Bridge / Packaging / Signing / Notarization / Release

Control Plane / Web / Prisma Sourceへ依存しない。

### `awop-protocol`

Runtime ServiceではなくBuild-time契約である。公開境界は次の3つとする。

```text
@awop/protocol/common
@awop/protocol/browser-api
@awop/protocol/runner-api
```

Browser APIとRunner APIは更新ライフサイクルが異なるため、Contract Versionを独立して管理する。Consumerはimmutable release tagまたはcommit SHAへ固定する。

## 3. Dependency方向

矢印は、左側のリポジトリがビルド時に使うAWOPの直接依存先を示す。

```text
awop-web            -> awop-protocol
awop-runner         -> awop-protocol
awop-control-plane  -> awop-protocol, awop-project-access, awop-repository-map, awop-workflow
awop-workflow       -> awop-protocol, awop-project-access, awop-repository-map
awop-repository-map -> awop-protocol, awop-project-access
```

Runtime通信は次の通りであり、Protocol Repositoryを通信経路の中継Serviceにはしない。

```text
Browser -> Caddy -> awop-web
                 -> awop-control-plane <-HTTPS/WSS-> Local Runner
```

Browser API Clientの`/api/*`はCaddyでControl PlaneへRouteする。BrowserとRunnerは、Control Planeと通信するためにProtocolで定義した公開契約を使う。

## 4. 移行状況

以下のArchitecture移行は完了した。

1. Source root間の依存方向をCIで固定
2. Protocol seamをVersion付きPackageへ抽出
3. Local Runnerを独立Repositoryへ分離
4. Frontend / Control PlaneのSource依存をHTTP / Browser API Client境界へ固定
5. `awop-control-plane`、`awop-web`、`awop-runner`、`awop-protocol`へ物理Repository分離
6. Control Plane内でProject Access、Repository Map、WorkflowをCrateに分離し、3つを独立リポジトリへ移行

各業務ライブラリの単独CIではビルドと単体テストを実行する。Control PlaneのCIでは固定リビジョンを組み合わせ、HTTP、DBトランザクション、配布ビルドを検証する。中央リポジトリはWebとControl Planeの配布ワークフロー、systemd unit、環境設定・公開入口の運用手順を管理する。 [独立ライブラリの版管理とCI](../adr/0009-control-plane-crate-ownership.md#独立ライブラリの版管理とci)

## 5. Runtime上維持する決定

- Control Serverが正式なWorkflow状態を管理する
- Local RunnerはControl Server永続状態を直接変更しない
- BrowserはLocal Runnerへ直接命令しない
- Local RunnerはSupervisor、AI CLI、Git、Worktree、TestをユーザーPC上で実行する
- 初期リリースでは状態変更を行うWorkflow Controllerを一台だけActiveにする
- Production originは`https://awop.app`とする
- Repository分割とRuntime Process分割は別の判断とする。ただし物理分離したProcessを別々に起動する構成では、公開OriginをCaddyで統合する

## 6. 変更時の判断基準

新しい実装では次を禁止する。

- Web、Control Plane、Runnerのアプリケーション実装を、別のアプリケーションから直接参照すること
- Server内部TypeをBrowser / RunnerのCross-boundary契約として利用すること
- Control PlaneへRunner Credential / local path / native runtime責務を持ち込むこと
- WebへDB / Prisma / Server Secretを持ち込むこと
- RunnerへControl Plane / Web / Prisma Sourceを持ち込むこと

境界を越えるデータは`awop-protocol`のVersion付き契約として定義する。
