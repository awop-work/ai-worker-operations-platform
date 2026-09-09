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

- Dashboard、Chat、Approval、MapなどのBrowser UI入口を提供する
- Browser向けHTTP APIをBrowser API Client経由で利用する
- Control PlaneのSource、Persistence、Workflow実装を直接Importしない
- Local Runnerへ直接命令しない

### Control Plane

- Project、Membership、Role / Permissionを管理する
- Request、Task、Execution、Queue、Claim、Lease、Conflict、Human Gateを管理する
- Artifact、Audit、Repository Mapを保持する
- Browser APIとRunner API / WSS endpointの実処理を所有する
- 現在のNext.js HTTP API Route (`src/app/api`) とprocess composition (`src/instrumentation.ts`) をServer Adapterとして所有する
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

Local RunnerとProtocolの物理Repository分離は完了している。このRepositoryにはRunner実装またはProtocol Sourceを置かない。WebとControl Planeはまだ同じRepositoryにあるが、Source依存境界はRepository分離可能な向きへ固定する。

```text
src/
├── app/
│   └── api/            # Control Plane HTTP entry (Next.js Route)
├── auth/               # Control Plane authentication / process composition
├── control-server/     # Control Plane domain / application / persistence
├── shared/             # Applicationに依存しない副作用のない共通処理
└── instrumentation.ts  # Control Plane process composition / runtime bridge
```

`src/app`の`api`以外はWeb Entryの配置先である。現在はBrowser UI Sourceをまだ配置していない。

`config/architecture-boundaries.json`をSource依存方向の機械可読な正本とし、`npm run check:architecture`で検査する。Boundary分類は最も具体的なrootを優先するため、`src/app/api`は`src/app`より優先してControl Planeとして分類される。`src/instrumentation.ts`もControl PlaneのComposition Rootとして同じ境界に置く。

```text
web-entry     -> web-entry, shared
control-plane -> control-plane, shared
shared        -> shared
```

Web EntryはControl Plane SourceをImportできない。Browser UIはHTTP API / Browser API Clientを境界とする。`src/app/api`はFramework上`src/app`配下にあるがServer AdapterなのでControl Planeに属する。`src/instrumentation.ts`、`src/auth/server-bootstrap.ts`、API Routeはすべて同じControl Plane境界にあるため、既存のprocess composition参照とRoute Dependency型参照を越境例外なしで表現できる。旧`typeOnlyExtractionSeams`は不要になり、例外許可は残さない。

Control Planeから`awop-runner` SourceへのImportは存在しない。Runner側もControl Plane SourceをImportせず、Repository間の結合点はVersion付きProtocolとHTTP / WSS APIである。

### 3.1 Protocol直接参照

通信契約の定義元は独立Repository [`awop-work/awop-protocol`](https://github.com/awop-work/awop-protocol) の`@awop/protocol` Packageである。monorepo内のWeb / Control Plane consumerは、Repository内Sourceではなく固定した外部Package Versionを`@awop/protocol/*`として参照する。

このRepositoryからProtocol workspaceは削除し、ProtocolのBuild / Typecheck / Releaseは`awop-protocol` Repositoryが所有する。Architecture境界検査では`@awop/protocol`を外部Package dependencyとして扱い、Web / Control Plane内部Source境界と混同しない。

Runnerも同じ独立Package境界を参照する。ServerとRunnerはそれぞれ互換Versionを固定し、Control PlaneまたはRunnerの内部Source Typeへ相互依存しない。

### 3.2 Standalone Runner Repository

`awop-runner`は独立した`package.json`、`package-lock.json`、native build、配布物生成、CI / Release Pipelineを持つ。Runner内部ModuleはRunner Repository内で閉じ、Cross-boundary参照は`@awop/protocol/*`に限定する。

Runner BuildにはNext.js、React、Prisma、Control Plane Sourceを含めない。Developer ID署名、notarization、Version付きZIP、User-scope install / update / uninstallなど、Runner固有のRelease lifecycleも`awop-runner`側で管理する。

### 3.3 Frontend API Client境界

FrontendのSource境界は`web-entry`として`src/app`へ定義する。ただしNext.js Server Routeである`src/app/api`は、より具体的なControl Plane rootとして分類する。

このRepositoryには現時点で`src/app/api`以外のBrowser UI Sourceがないため、既存UIのSource Importを書き換える対象はない。代わりにArchitecture Gateで、今後追加するWeb EntryからControl Plane Sourceへの直接Importを拒否する。Browser UIからServer機能を利用するときはHTTP APIとBrowser API Clientを利用し、通信契約は`awop-protocol`のBrowser向け契約へ寄せる。

`shared`はApplication間の雑多な共有場所として拡張しない。通信契約はProtocol、Application固有処理は所有Componentへ配置する。

## 4. 推奨Repository構成

最終的なRepository境界は次の4つを基本とする。

```text
awop-work/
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

手順1〜4は完了している。手順5についても、既存の`src/app/api`と`src/instrumentation.ts`をControl PlaneのServer Adapter / Composition Rootとして明示し、`web-entry`からControl Plane SourceへのImportをArchitecture Gateで拒否する境界まで完了した。現在Browser UI Sourceは存在しないため、個別UIのAPI Client置換作業は発生しない。UI追加時はHTTP API / Browser API Client境界を使用する。

残るArchitecture移行は手順6の物理Repository分離である。分離時の所有先は次の通りとする。

- `awop-control-plane`: `src/app/api`、`src/auth`、`src/control-server`、`src/instrumentation.ts`、Prisma、Server側Build / Test / Migration
- `awop-web`: Browser UI、Browser API Client、Web固有Build / Test / Release
- `awop-protocol`: Browser / Runner通信契約
- `awop-runner`: Local Runner実装とRelease

Repositoryを分けても初期Runtimeを必ず別Processにするわけではなく、Production origin `https://awop.app`を維持する。

## 6. Repository分離Gate

`awop-web` / `awop-control-plane`へ物理分離する前に、次を満たす。

1. Web EntryからControl Plane SourceへのImportがArchitecture Gateで0件である
2. Control PlaneがWeb UI Sourceへ依存しない
3. Browser API契約を`awop-protocol`またはWeb側API Client境界から参照できる
4. Control Plane側へ`src/app/api`、認証、Domain、Persistence、Prisma、Workflow Controllerをまとめて移せる
5. Web側へBrowser UIとAPI Clientだけを移し、Control PlaneのDB / Secret / Runtime依存を持ち込まない
6. 分離後も同一Origin、認証Cookie、CSRF、CORS / Origin検証の要件を維持する

現在1、2はSource境界として満たしている。3は既存`@awop/protocol`契約を利用しつつ、UI実装時にBrowser API Clientへ接続する。4〜6は物理Repository作成・移行時に検証する。

## 7. 変更時の判断基準

Repositoryを同じに置くこと自体を密結合とはみなさない。次を防ぐことを優先する。

- Component間のSource直接参照
- 一方の内部変更が他方のBuildを暗黙に壊すこと
- 異なるRelease lifecycleを一つのArtifactへ結合すること
- Credential / Persistence / native runtimeなど異なるSecurity境界を越えて実装を共有すること

コードを分けること自体ではなく、Version付き契約を境界にする。
