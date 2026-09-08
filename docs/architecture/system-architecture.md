# AWOP システム構成とRepository境界

この文書は、AWOPのRuntime構成、Source Codeの責務境界、将来のRepository分割方針を一つにまとめるArchitecture文書である。要件の正本は`requirements/`であり、この文書は`requirements/01-overview.md`、`requirements/05-local-runner.md`、`requirements/10-deployment-and-quality.md`を満たすための設計を示す。

## 1. Runtimeのシステム境界

AWOPは管理をControl Server、実行をLocal Runnerへ分離する。BrowserはLocal Runnerへ直接接続しない。Local RunnerはControl Serverの永続化層へ直接アクセスしない。

初期リリースの現行決定では、Next.js Web / Internal APIとWorkflow Controllerは一つのControl Server processで動かす。次の図は現在のRuntime境界を示す。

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

このADR変更ではRuntime Processを分割しない。将来WebとControl Planeを別Processまたは別Repositoryへ分離する場合も、Production originは`https://awop.app`のままとし、Caddyで同一Originへ集約する。

## 2. 論理Componentの責務

### Web Entry

現在の`src/app`はNext.js UIに加えてHTTP API Routeの入口も持つため、物理分割まで`web-entry`と呼ぶ。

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

    Web -. "package dependency" .-> Protocol
    Control -. "package dependency" .-> Protocol
    Runner -. "package dependency" .-> Protocol
    Web -->|HTTPS| Control
    Runner <-->|HTTPS / WSS| Control
```

Protocolを通信経路の途中に置かない。実際のServer入口はControl Planeが所有するHTTP / WSS endpointである。

## 3. 現在のRepository内境界

物理的なRepository分割が完了するまでは、次のSource rootを独立Componentとして扱う。

```text
src/
├── app/               # Web / Next.js entrypoints
├── auth/              # Control Plane authentication / process composition
├── control-server/    # Control Plane domain / application / persistence
├── local-runner/      # Local Runner + 未抽出のRunner Protocol seam
├── shared/            # 分離可能な共有契約・副作用のない共通処理
└── instrumentation.ts # Next.js process runtime bridge
```

依存方向は`config/architecture-boundaries.json`を正本とし、`npm run check:architecture`で検査する。

```text
server-runtime-bridge -> server-runtime-bridge, control-plane, shared
runner-protocol       -> runner-protocol, shared
web-entry             -> web-entry, server-runtime-bridge, control-plane, shared
control-plane         -> control-plane, runner-protocol, shared
runner                -> runner, runner-protocol, shared
shared                -> shared
```

`src/auth/server-bootstrap.ts`はControl Plane内部のProcess Composition Moduleとして扱う。`src/auth/server-runtime-owner.ts`などのControl Plane実装から実行時に利用されるため、独立Componentにはしない。一方、`src/instrumentation.ts`はNext.js RouteからProcess-owned dependencyを取得するFramework Bridgeであり、`server-runtime-bridge`境界として分離する。

Control PlaneからWeb EntryへのRuntime Importは許可しない。`server-bootstrap.ts`が現在Web Routeから参照しているのはRoute Dependencyの型だけであり、この型依存だけをファイル単位の一時Seamとして列挙する。将来`awop-web`を分離する前にRoute implementationから契約を抽出する。

現在の`src/local-runner/pairing-client.ts`と`src/local-runner/transport-session-contract.ts`はPath上はRunner配下にあるが、ServerとRunnerの双方が利用する副作用のない通信契約であるため、移行中は`runner-protocol`境界として扱う。Phase 2で`awop-protocol`へ物理抽出する。

禁止する代表例は次の通り。

```text
control-plane -X-> web-entry runtime code
runner        -X-> control-plane runtime code
runner        -X-> web-entry
control-plane -X-> runner runtime code
shared        -X-> web-entry / control-plane / runner
```

### 3.1 一時的な型抽出Seam

Architecture Checkは越境型依存も通常は拒否する。移行中に残す型依存は`config/architecture-boundaries.json`の`typeOnlyExtractionSeams`へ送信元、送信先、解消理由をファイル単位で列挙する。

現在は2種類だけを認める。

1. `src/auth/server-bootstrap.ts`から8つのNext.js API RouteへのRoute Dependency型参照。Web / Control Plane分離前にRoute契約をimplementationから抽出して解消する。
2. 次のRunner側3ファイルから`src/control-server/analysis/change-set-draft.ts`への`MapChangeSetDraft`型参照。Phase 2で`awop-protocol`へ移して解消する。
   - `src/local-runner/analysis-draft-message.ts`
   - `src/local-runner/analysis-draft-parser.ts`
   - `src/local-runner/analysis-draft-transport.ts`

Guardは次を強制する。

- 列挙した送信元以外から同じ越境Importを追加できない
- `import type`以外へ変えると失敗する
- 対象Importを削除した後に古いSeam設定を残すと失敗する
- `src`配下へ境界未分類のSource Fileを追加できない

`shared`は恒久的な雑多共有Directoryとして拡張しない。RunnerとControl Plane間の通信契約に属する型は`awop-protocol`へ抽出し、各Application固有のUtilityはそれぞれのComponentへ戻す。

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

UIとBrowser API Clientだけを所有する。現在`src/app/api`にあるServer入口はWeb分離時にControl Plane側へ移し、`awop-web`からはHTTP契約だけを利用する。Prisma、Runner実装、Control Planeの内部Domain Moduleを持たない。

### awop-runner

macOS配布物として独立Version、独立Release Pipeline、独立package-lockを持つ。Next.js、React、Prismaを依存へ含めない。

### awop-protocol

Browser APIとRunner APIの契約を分ける。特にRunnerはServerと同時更新できないため、Runner Protocolは複数Versionの互換期間を管理できる形にする。

## 5. 最終的に目指す構成

次の図は物理Repository分割後の目標であり、初期リリースの現行Process構成そのものではない。

```mermaid
flowchart TB
    subgraph BuildTime["Build / Release"]
        Protocol["awop-protocol\nBrowser API / Runner Protocol"]
        WebRepo["awop-web"]
        ControlRepo["awop-control-plane"]
        RunnerRepo["awop-runner"]

        WebRepo -. "package dependency" .-> Protocol
        ControlRepo -. "package dependency" .-> Protocol
        RunnerRepo -. "package dependency" .-> Protocol
    end

    subgraph Runtime["Target Runtime"]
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

Repositoryが分かれても、RuntimeのSecurity境界とData所有権は変えない。Web / Control PlaneのProcess分離は別途ADRで決定するまで実施しない。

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

この段階ではRuntimeを変更しない。現在のDirectory境界をCIで強制し、RunnerとControl PlaneのRuntime実装依存を増やさない。Pairingの登録結果やRunner Availabilityのように明確なCross-boundary projectionは`src/shared`へ先行して寄せる。

### Phase 2: Protocol抽出

`src/shared`と`runner-protocol`境界を棚卸しし、通信契約だけをVersion付き`awop-protocol` Packageへ移す。`MapChangeSetDraft`の一時的な型抽出Seamもここで解消する。Application固有UtilityはProtocolへ入れない。

### Phase 3: Runner分離

Local Runnerを別Repositoryへ移し、独立したDependency、Build、署名、notarization、Release Pipelineを持たせる。Control Planeとは公開済みProtocolだけで接続する。

### Phase 4: Web / Control Plane分離

Frontendの独立Releaseに価値が出た時点で`awop-web`を分離する。`src/app/api`相当のServer入口はControl Planeへ移し、Route dependency型の一時Seamを解消する。Control Plane内部は同じDB所有権を維持し、APIとWorkflow Controllerを過度にMicroservice化しない。Process分割が必要な場合は別ADRで判断する。

## 8. Architecture変更時の規則

- 新しい越境依存が必要になった場合、Import Guardを迂回せずADRでData所有権と責務を確認する
- 一時的な型抽出Seamを増やす場合も、対象Fileと解消Phaseを明記する
- ProtocolへBusiness Logic、DB Client、File System、Keychain、Process起動処理を入れない
- RunnerからControl PlaneのDBへ直接接続しない
- WebからRunnerへ直接接続しない
- 同一Origin要件とProcess / Repository構成を混同しない
- Repository分割を目的化せず、独立Build、独立Release、障害範囲、Security境界が実際に改善する単位で分ける
