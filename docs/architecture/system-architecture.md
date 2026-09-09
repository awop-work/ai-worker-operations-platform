# AWOP システム構成とRepository境界

この文書は、AWOPのRuntime構成、Source Codeの責務境界、Repository分割方針をまとめるArchitecture文書である。要件の正本は`requirements/`であり、この文書は`requirements/01-overview.md`、`requirements/05-local-runner.md`、`requirements/10-deployment-and-quality.md`を満たすための設計を示す。

## 1. Runtimeのシステム境界

AWOPは管理をControl Server、実行をLocal Runnerへ分離する。BrowserはLocal Runnerへ直接接続しない。Local RunnerはControl Serverの永続化層へ直接アクセスしない。

```mermaid
flowchart TB
    User["User"]
    Browser["Browser"]
    Proxy["Caddy / awop.app"]
    Control["Control Server process\nNext.js Web / Internal API\nWorkflow Controller"]
    DB[(PostgreSQL)]
    Artifact[(Artifact Storage)]
    Runner["Local Runner\nSupervisor / Worker / Git / Test"]
    GitHub["GitHub Repository"]
    Provider["AI Provider"]

    User --> Browser
    Browser -->|HTTPS| Proxy
    Proxy --> Control
    Control --> DB
    Control --> Artifact
    Control <-->|HTTPS / WSS\nTask / Result / Heartbeat| Runner
    Runner <-->|Git / GitHub CLI| GitHub
    Runner -->|許可済みContextのみ| Provider
```

初期リリースではNext.js Web / Internal APIとWorkflow Controllerを一つのControl Server processで動かす。Repository分割はRuntime Process分割を意味しない。将来WebとControl Planeを別Processまたは別Repositoryへ分離する場合も、Production originは`https://awop.app`のままとし、Caddyで同一Originへ集約できる。

## 2. 論理Componentの責務

### Web Entry

- Dashboard、Chat、Approval、MapなどのUI入口を提供する
- Browser向けHTTP API RouteをControl Planeへ接続する
- Control PlaneのPersistenceやWorkflow実装をBrowser Clientへ露出しない
- Local Runnerへ直接命令しない

### Control Plane

- Project、Membership、Role / Permissionを管理する
- Request、Task、Execution、Queue、Claim、Lease、Conflict、Human Gateを管理する
- Artifact、Audit、Repository Mapを保持する
- Browser APIとRunner API / WSS endpointの実処理を所有する
- Local RunnerのローカルPath、Git Credential、AI CLI Credentialを保持しない

### Local Runner

Local Runnerは独立Repository [`awop-work/awop-runner`](https://github.com/awop-work/awop-runner) が所有する。

- AI CLI、Git、Worktree、Test、BuildをユーザーPC上で実行する
- Keychain、Repository Path、Checkpointなどのローカル状態を保持する
- Control PlaneとはVersion付きRunner Protocolを介して通信する
- Control PlaneのSource Code、DB Client、Prisma Schemaへ依存しない
- Source、native bridge、packaging、package-lock、CI / Release PipelineをControl Plane Repositoryから独立して管理する

### Protocol

`awop-protocol`はRuntime Serviceではない。Web、Control Plane、Runnerの間で交換するMessageのSchema、Envelope、Error Code、Version互換規則を定義するBuild-time契約である。

```mermaid
flowchart LR
    Protocol["awop-protocol\nSchema / Envelope / Error / Version"]
    Web["Web Entry"]
    Control["Control Plane"]
    Runner["awop-runner"]

    Web -. "package dependency" .-> Protocol
    Control -. "package dependency" .-> Protocol
    Runner -. "package dependency" .-> Protocol
    Web -->|HTTPS| Control
    Runner <-->|HTTPS / WSS| Control
```

Protocolを通信経路の途中に置かない。実際のServer入口はControl Planeが所有するHTTP / WSS endpointである。

## 3. 現在のRepository境界

Local RunnerとProtocolの物理Repository分離は完了している。このRepositoryにはRunner実装またはProtocol Sourceを置かない。

```text
src/
├── app/               # Web / Next.js entrypoints
├── auth/              # Control Plane authentication / process composition
├── control-server/    # Control Plane domain / application / persistence
├── shared/            # Applicationに依存しない副作用のない共通処理
└── instrumentation.ts # Next.js process runtime bridge
```

`config/architecture-boundaries.json`をSource依存方向の機械可読な正本とし、`npm run check:architecture`で検査する。

```text
server-runtime-bridge -> server-runtime-bridge, control-plane, shared
web-entry             -> web-entry, server-runtime-bridge, control-plane, shared
control-plane         -> control-plane, shared
shared                -> shared
```

Control Planeから`awop-runner` SourceへのImportは存在しない。Runner側もControl Plane SourceをImportせず、Repository間の結合点はVersion付きProtocolとHTTP / WSS APIである。

### 3.1 Protocol直接参照

通信契約の定義元は独立Repository [`awop-work/awop-protocol`](https://github.com/awop-work/awop-protocol) の`@awop/protocol` Packageである。monorepo内のWeb / Control Plane consumerは、Repository内Sourceではなく固定した外部Package Versionを`@awop/protocol/*`として参照する。

このRepositoryからProtocol workspaceは削除し、ProtocolのBuild / Typecheck / Releaseは`awop-protocol` Repositoryが所有する。Architecture境界検査では`@awop/protocol`を外部Package dependencyとして扱い、Web / Control Plane内部Source境界と混同しない。

Runnerも同じ独立Package境界を参照する。ServerとRunnerはそれぞれ互換Versionを固定し、Control PlaneまたはRunnerの内部Source Typeへ相互依存しない。

### 3.2 Standalone Runner Repository

`awop-runner`は独立した`package.json`、`package-lock.json`、native build、配布物生成、CI / Release Pipelineを持つ。Runner内部ModuleはRunner Repository内で閉じ、Cross-boundary参照は`@awop/protocol/*`に限定する。

Runner BuildにはNext.js、React、Prisma、Control Plane Sourceを含めない。Developer ID署名、notarization、Version付きZIP、User-scope install / update / uninstallなど、Runner固有のRelease lifecycleも`awop-runner`側で管理する。

### 3.3 Web / Control Planeの一時Seam

`src/auth/server-bootstrap.ts`からNext.js API RouteへのRoute Dependency型参照だけを`config/architecture-boundaries.json`の`typeOnlyExtractionSeams`で明示する。FrontendをControl Planeから分離する前に、Route implementationから契約を抽出して解消する。

`shared`はApplication間の雑多な共有場所として拡張しない。通信契約はProtocol、Application固有処理は所有Componentへ配置する。

## 4. 推奨Repository構成

最終的なRepository境界は次の4つを基本とする。

```text
ka-akehi/
├── awop-control-plane/
│   ├── apps/api/
│   ├── apps/workflow-controller/
│   ├── packages/domain/
│   ├── packages/application/
│   ├── packages/persistence/
│   └── prisma/
├── awop-web/
│   └── Next.js/
├── awop-runner/
│   ├── Source / native / packaging
│   └── independent CI / release
└── awop-protocol/
    ├── browser-api/
    ├── runner-api/
    └── common/
```

APIとWorkflow Controllerは同じ業務状態とDBを所有するため、同じControl Plane境界へ置く。Processを分割するかはRuntime要件で判断し、Source Repository分割とは独立させる。

## 5. 移行状況

疎結合化は次の順で進める。

1. `src/shared`をProtocol / Server内部 / Runner内部へ分類する
2. Runner Protocolを独立させる
3. RunnerからServer内部Sourceへの参照を禁止する
4. `awop-runner`を別Repositoryへ移す
5. FrontendがControl Server Sourceを直接参照しないようAPI Client化する
6. 必要になった段階で`awop-web` / `awop-control-plane`をRepository分離する

現在は**手順4のRunner Repository分離まで完了**している。次のArchitecture移行対象は手順5のFrontend API Client境界である。

## 6. 変更時の判断基準

Repositoryを同じに置くこと自体を密結合とはみなさない。次を防ぐことを優先する。

- Component間のSource直接参照
- 一方の内部変更が他方のBuildを暗黙に壊すこと
- 異なるRelease lifecycleを一つのArtifactへ結合すること
- Credential / Persistence / native runtimeなど異なるSecurity境界を越えて実装を共有すること

コードを分けること自体ではなく、Version付き契約を境界にする。
