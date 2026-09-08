# AWOP システム構成とRepository境界

この文書は、AWOPのRuntime構成、Source Codeの責務境界、将来のRepository分割方針を一つにまとめるArchitecture文書である。要件の正本は`requirements/`であり、この文書は`requirements/01-overview.md`、`requirements/05-local-runner.md`、`requirements/10-deployment-and-quality.md`を満たすための設計を示す。

## 1. Runtimeのシステム境界

AWOPは管理をControl Plane、実行をLocal Runnerへ分離する。BrowserはLocal Runnerへ直接接続しない。Local RunnerはControl Planeの永続化層へ直接アクセスしない。

```mermaid
flowchart TB
    User["User"]
    Browser["Browser"]
    Proxy["Caddy / awop.app"]
    Web["Web UI"]
    Control["Control Plane\nAPI / Workflow Controller"]
    DB[(PostgreSQL)]
    Artifact[(Artifact Storage)]
    Runner["Local Runner\nSupervisor / Worker / Git / Test"]
    GitHub["GitHub Repository"]
    Provider["AI Provider"]

    User --> Browser
    Browser -->|HTTPS| Proxy
    Proxy -->|UI routes| Web
    Proxy -->|API routes| Control
    Web -->|HTTPS API| Control
    Control --> DB
    Control --> Artifact
    Control <-->|HTTPS / WSS\nTask / Result / Heartbeat| Runner
    Runner <-->|Git / GitHub CLI| GitHub
    Runner -->|許可済みContextのみ| Provider
```

初期リリースでは、Web、Control Plane、PostgreSQL、Artifact Storageを同一VPSへ配置してよい。RepositoryやProcessを分離しても、Production originは`https://awop.app`のままとし、Caddyで同一Originへ集約する。

## 2. 責務

### Web

- Dashboard、Chat、Approval、MapなどのUIを提供する
- Control Planeの公開されたBrowser APIだけを利用する
- Control PlaneのPersistenceやWorkflow実装へ直接依存しない
- Local Runnerへ直接命令しない

### Control Plane

- Project、Membership、Role / Permissionを管理する
- Request、Task、Execution、Queue、Claim、Lease、Conflict、Human Gateを管理する
- Artifact、Audit、Repository Mapを保持する
- Browser APIとRunner API / WSS endpointを提供する
- Local RunnerのローカルPath、Git Credential、AI CLI Credentialを保持しない

### Local Runner

- AI CLI、Git、Worktree、Test、BuildをユーザーPC上で実行する
- Keychain、Repository Path、Checkpointなどのローカル状態を保持する
- Control PlaneとはVersion付きRunner Protocolを介して通信する
- Control PlaneのSource Code、DB Client、Prisma Schemaへ依存しない

### Protocol

`awop-protocol`はServer ProcessでもProxyでもEndpointでもない。Web、Control Plane、Runnerの間で交換できるMessageのSchema、Envelope、Error Code、Version互換規則を定義するBuild-timeの契約である。

```mermaid
flowchart LR
    Protocol["awop-protocol\nSchema / Envelope / Error / Version"]
    Web["awop-web"]
    Control["awop-control-plane"]
    Runner["awop-runner"]

    Protocol -. "package dependency" .-> Web
    Protocol -. "package dependency" .-> Control
    Protocol -. "package dependency" .-> Runner
    Web -->|HTTPS| Control
    Runner <-->|HTTPS / WSS| Control
```

Protocolを通信経路の途中に置かない。実際のServer入口はControl Planeが所有するHTTP / WSS endpointである。

## 3. 現在のRepository内境界

物理的なRepository分割が完了するまでは、次のSource rootを独立Componentとして扱う。

```text
src/
├── app/             # Browser / Next.js entrypoints
├── auth/            # Control Plane authentication
├── control-server/  # Control Plane domain / application / persistence
├── local-runner/    # Local Runner
└── shared/          # 分離可能な共有契約・副作用のない共通処理
```

依存方向は`config/architecture-boundaries.json`を正本とし、`npm run check:architecture`で検査する。

```text
browser       -> browser, control-plane, shared
control-plane -> control-plane, shared
runner        -> runner, shared
shared        -> shared
```

禁止する代表例は次の通り。

```text
runner        -X-> control-plane
runner        -X-> browser
control-plane -X-> runner
shared        -X-> browser / control-plane / runner
```

`shared`は恒久的な雑多共有Directoryとして拡張しない。RunnerとControl Plane間の通信契約に属する型は将来`awop-protocol`へ抽出し、各Application固有のUtilityはそれぞれのComponentへ戻す。

## 4. Repositoryの推奨構成

分離時のRepositoryは次の4境界を基本とする。

```text
ka-akehi/
├── awop-control-plane/
│   ├── apps/
│   │   ├── api/
│   │   └── workflow-controller/
│   ├── packages/
│   │   ├── domain/
│   │   ├── application/
│   │   └── persistence/
│   └── prisma/
│
├── awop-web/
│   └── Next.js/
│
├── awop-runner/
│   ├── src/
│   ├── native/
│   └── packaging/
│
└── awop-protocol/
    ├── browser-api/
    ├── runner-api/
    └── common/
```

### awop-control-plane

APIとWorkflow Controllerは同じ業務状態とDBを所有するため、一つのRepository / Bounded Contextに置く。Processを分割するかはRuntime要件で決め、Source Repository分割とは独立させる。

### awop-web

UIとBrowser API Clientだけを所有する。Prisma、Runner実装、Control Planeの内部Domain Moduleを持たない。

### awop-runner

macOS配布物として独立Version、独立Release Pipeline、独立package-lockを持つ。Next.js、React、Prismaを依存へ含めない。

### awop-protocol

Browser APIとRunner APIの契約を分ける。特にRunnerはServerと同時更新できないため、Runner Protocolは複数Versionの互換期間を管理できる形にする。

## 5. 最終的に目指す構成

```mermaid
flowchart TB
    subgraph BuildTime["Build / Release"]
        Protocol["awop-protocol\nBrowser API / Runner Protocol"]
        WebRepo["awop-web"]
        ControlRepo["awop-control-plane"]
        RunnerRepo["awop-runner"]

        Protocol -.-> WebRepo
        Protocol -.-> ControlRepo
        Protocol -.-> RunnerRepo
    end

    subgraph Runtime["Runtime"]
        Browser["Browser"]
        Caddy["Caddy\nhttps://awop.app"]
        WebRuntime["Web UI"]
        ControlRuntime["Control Plane\nAPI / Workflow Controller"]
        DB[(PostgreSQL)]
        Artifact[(Artifact Storage)]
        RunnerRuntime["Local Runner"]

        Browser --> Caddy
        Caddy --> WebRuntime
        Caddy --> ControlRuntime
        WebRuntime -->|Browser API| ControlRuntime
        ControlRuntime --> DB
        ControlRuntime --> Artifact
        RunnerRuntime <-->|Runner Protocol over HTTPS / WSS| ControlRuntime
    end
```

Repositoryが分かれても、RuntimeのSecurity境界とData所有権は変えない。

## 6. Version方針

BrowserはWebとControl Planeを同じDeployment単位で更新できるため、Browser APIは短い互換期間でよい。

RunnerはユーザーPCに残るため、次を必須とする。

- Runner自身のApplication VersionとProtocol Versionを分ける
- 接続時に互いの対応Protocol Versionを確認する
- ServerはRelease Policyで定めた範囲の旧Runner Protocolを受理できるようにする
- 非対応Versionは曖昧に処理せず、Task受領を停止して更新手順を示す
- Protocol変更はServer内部のTypeScript型変更だけで完了扱いにしない

## 7. 移行順

### Phase 1: 依存方向の固定

この段階ではRuntimeを変更しない。現在のDirectory境界をCIで強制し、RunnerとControl Planeの直接依存を増やさない。

### Phase 2: Protocol抽出

`src/shared`を棚卸しし、通信契約だけをVersion付き`awop-protocol` Packageへ移す。Application固有UtilityはProtocolへ入れない。

### Phase 3: Runner分離

Local Runnerを別Repositoryへ移し、独立したDependency、Build、署名、notarization、Release Pipelineを持たせる。Control Planeとは公開済みProtocolだけで接続する。

### Phase 4: Web / Control Plane分離

Frontendの独立Releaseに価値が出た時点で`awop-web`を分離する。Control Plane内部は同じDB所有権を維持し、APIとWorkflow Controllerを過度にMicroservice化しない。

## 8. Architecture変更時の規則

- 新しい越境依存が必要になった場合、Import Guardを迂回せずADRでData所有権と責務を確認する
- ProtocolへBusiness Logic、DB Client、File System、Keychain、Process起動処理を入れない
- RunnerからControl PlaneのDBへ直接接続しない
- WebからRunnerへ直接接続しない
- 同一Origin要件とProcess / Repository構成を混同しない
- Repository分割を目的化せず、独立Build、独立Release、障害範囲、Security境界が実際に改善する単位で分ける
