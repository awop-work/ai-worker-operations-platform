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
- Project、Membership、Role / Permission
- Request、Task、Execution、Queue、Claim、Lease、Conflict、Human Gate
- Artifact、Audit、Repository Map
- Workflow Controller
- PostgreSQL / Prisma
- Server側Build / Test / Migration / CI
- Server公開入口のReverse Proxy / TLS設定

Browser UIやLocal Runner実装をSource Importしない。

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

```text
awop-web           -> awop-protocol
awop-control-plane -> awop-protocol
awop-runner        -> awop-protocol
awop-protocol      -> none of the runtime repositories
```

Runtime通信は次の通りであり、Protocol Repositoryを通信経路の中継Serviceにはしない。

```text
Browser -> Caddy -> awop-web
                 -> awop-control-plane <-HTTPS/WSS-> Local Runner
```

Browser API Clientの`/api/*`はCaddyでControl PlaneへRouteする。Repository間でruntime implementation Sourceを共有しない。

## 4. 移行状況

以下のArchitecture移行は完了した。

1. Source root間の依存方向をCIで固定
2. Protocol seamをVersion付きPackageへ抽出
3. Local Runnerを独立Repositoryへ分離
4. Frontend / Control PlaneのSource依存をHTTP / Browser API Client境界へ固定
5. `awop-control-plane`、`awop-web`、`awop-runner`、`awop-protocol`へ物理Repository分離

この仕様RepositoryからApplication Runtime Source、Prisma、Server側CIを削除し、今後のApplication変更は各所有RepositoryのPRで行う。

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

- Component間のruntime Source直接参照
- Server内部TypeをBrowser / RunnerのCross-boundary契約として利用すること
- Control PlaneへRunner Credential / local path / native runtime責務を持ち込むこと
- WebへDB / Prisma / Server Secretを持ち込むこと
- RunnerへControl Plane / Web / Prisma Sourceを持ち込むこと

境界を越えるデータは`awop-protocol`のVersion付き契約として定義する。
