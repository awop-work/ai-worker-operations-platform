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

Protocol抽出とRepository分割準備はRuntime Processを分割しない。将来WebとControl Planeを別Processまたは別Repositoryへ分離する場合も、Production originは`https://awop.app`のままとし、Caddyで同一Originへ集約する。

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

物理的なRepository分割が完了するまでは、次のSource rootを独立Componentとして扱う。Repository rootはnpm workspacesとしてProtocolとRunnerのPackage境界を管理する。

```text
src/
├── awop-protocol/     # @awop/protocol workspace / Wire契約
├── app/               # Web / Next.js entrypoints
├── auth/              # Control Plane authentication / process composition
├── control-server/    # Control Plane domain / application / persistence
├── local-runner/      # @awop/runner workspace / Local Runner実装
├── shared/            # Applicationに依存しない副作用のない共通処理
└── instrumentation.ts # Next.js process runtime bridge
```

`src/awop-protocol`と`src/local-runner`はそれぞれ自分の`package.json`と`tsconfig.json`を持つ。Protocolは`npm run build:protocol` / `npm run typecheck:protocol`、Runnerは`npm run build:runner` / `npm run typecheck:runner`で独立境界を検証する。Runnerの型検査・BuildではProtocolを先にBuildし、`@awop/protocol`の公開Package成果物を参照する。

依存方向は`config/architecture-boundaries.json`を正本とし、`npm run check:architecture`で検査する。

```text
awop-protocol         -> awop-protocol
server-runtime-bridge -> server-runtime-bridge, control-plane, shared, awop-protocol
web-entry             -> web-entry, server-runtime-bridge, control-plane, shared, awop-protocol
control-plane         -> control-plane, shared, awop-protocol
runner                -> runner, awop-protocol
shared                -> shared, awop-protocol
```

`awop-protocol`からWeb Entry、Control Plane、Runner、`shared`へのImportは禁止する。Runnerから`shared`、Control Plane、Web EntryへのImportも禁止する。ProtocolにDB Client、Prisma、File System、Keychain、Process起動、AI CLI実行などのApplication / Runtime責務を入れない。

Package境界として指定した`awop-protocol`と`runner`では、Repository root alias、Package root外への相対Import、Package Manifestに未宣言のbare DependencyもArchitecture Checkで拒否する。monorepoのhoistやroot設定に偶然依存するSourceを物理Repositoryへ持ち出さないための検査である。

`src/auth/server-bootstrap.ts`はControl Plane内部のProcess Composition Moduleとして扱う。`src/auth/server-runtime-owner.ts`などのControl Plane実装から実行時に利用されるため、独立Componentにはしない。一方、`src/instrumentation.ts`はNext.js RouteからProcess-owned dependencyを取得するFramework Bridgeであり、`server-runtime-bridge`境界として分離する。

Control PlaneからWeb EntryへのRuntime Importは許可しない。`server-bootstrap.ts`が現在Web Routeから参照しているのはRoute Dependencyの型だけであり、この型依存だけをファイル単位の一時Seamとして列挙する。将来`awop-web`を分離する前にRoute implementationから契約を抽出する。

### 3.1 Protocol直接参照

Phase 2でProtocol契約の互換re-export shimは削除した。通信契約の定義元は`src/awop-protocol`の`@awop/protocol` Packageである。旧Pathを維持するためだけの中継Fileを再導入しない。

Phase 3ではWeb Entry、Control Plane、Local Runnerを含むconsumerのProtocol参照を`@awop/protocol/*`へ統一した。monorepo内の型検査ではtsconfigのpathsで同じPackage名を`src/awop-protocol` Sourceへ解決し、Runner Package単体では`@awop/protocol`のBuild成果物へ解決する。これによりbranded型の定義を二重化せず、Runnerを別Repositoryへ移すときもSource importを書き換える必要がない。

`src/local-runner/transport-session-contract.ts`はConnector / Channel / AuthorityなどRunner RuntimeのPortも所有するため、ファイル全体をProtocolへ移さない。`RunnerSession`などの純粋Wire DTOだけを`src/awop-protocol/runner-transport-contract.ts`へ抽出し、Runner側定義とはcompile-time互換性検査を行う。

`MapChangeSetDraft`のWire DTOは`src/awop-protocol/map-change-set-draft-contract.ts`へ抽出した。Control PlaneのBuilder / ParserはApplication実装として残し、Protocol DTOとの構造互換性をcompile-timeで検査する。Runner側のParser / Message / TransportはProtocol DTOを直接参照し、Control PlaneのSourceへ依存しない。

### 3.2 Runner workspace境界

`src/local-runner`は`@awop/runner`として独立した`package.json`と`tsconfig.json`を持つ。Runner内部のModule参照は相対`.js` specifier、Cross-boundary参照は`@awop/protocol/*`に限定する。Repository rootの`@/src/...` alias、`src/shared`、Next.js、React、PrismaをRunner Packageへ持ち込まない。

Runner Package内の相対Importは`src/local-runner`から外へ出してはならず、bare packageをImportする場合は`src/local-runner/package.json`へDependencyを明示する。`@awop/runner`自身のBuild ScriptもPackage内のTypeScript Compileとnative buildだけで完結し、Repository rootのBuild Toolを呼び出さない。

Runner固有のRuntime ConfigurationとLog RedactionはRunner Packageが所有する。Operation IdentityとHealth DTOは通信契約であるためProtocol Packageが所有する。この分類により、Runnerを物理移動してもControl Plane / shared Sourceをコピーする必要がない。

現Repositoryではroot `package-lock.json`がworkspace依存を固定している。`awop-runner`を物理Repositoryへ作成した時点でRunner側に独立`package-lock.json`を生成し、`@awop/protocol`を公開済みVersionへ固定する。

### 3.3 一時的な型抽出Seam

Architecture Checkは越境型依存も通常は拒否する。移行中に残す型依存は`config/architecture-boundaries.json`の`typeOnlyExtractionSeams`へ送信元、送信先、解消理由をファイル単位で列挙する。

現在認めるSeamは、`src/auth/server-bootstrap.ts`から8つのNext.js API RouteへのRoute Dependency型参照だけである。Web / Control Plane分離前にRoute契約をimplementationから抽出して解消する。

Runner / Control Plane間のtype-only extraction seamはPhase 2で解消済みであり、Control PlaneからRunner実装へのImportとRunnerからControl Plane実装へのImportは許可しない。

Guardは次を強制する。

- 列挙した送信元以外から同じ越境Importを追加できない
- `import type`以外へ変えると失敗する
- 対象Importを削除した後に古いSeam設定を残すと失敗する
- `src`配下へ境界未分類のSource Fileを追加できない

`shared`は恒久的な雑多共有Directoryとして拡張しない。RunnerとControl Plane間の通信契約に属する型は`awop-protocol`を定義元とし、各Application固有のUtilityはそれぞれのComponentへ戻す。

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

macOS配布物として独立Version、独立Release Pipeline、独立package-lockを持つ。Next.js、React、Prismaを依存へ含めない。現在の`@awop/runner` workspaceはSource / Dependency / Build境界を先に実体化したものであり、物理Repository作成後も同じPackage境界を維持する。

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

`src/awop-protocol/package.json`のPackage VersionとWire Schema Versionは別概念として扱う。Packageを更新してもWire互換性が変わらない場合があり、逆にWire Version変更時は互換PolicyとTestを必須にする。

## 7. 移行順

### Phase 1: 依存方向の固定 — 完了

現在のDirectory境界をCIで強制し、RunnerとControl PlaneのRuntime実装依存を増やさない。Pairingの登録結果やRunner Availabilityのように明確なCross-boundary projectionを共有契約へ先行して寄せた。

### Phase 2: Protocol抽出 — 完了

通信契約の定義元をRepository内`src/awop-protocol` Packageへ移し、Protocol単体Build / TypecheckとArchitecture Guardを追加した。共通Envelope、Internal API、Runner登録 / Availability、Pairing、Runner Session DTO、Map Change Set Draft DTOをProtocol側へ抽出した。

Application固有UtilityやTransport Connector / ChannelなどのRuntime PortはProtocolへ入れない。Runner / Control Plane間の直接Source依存とtype-only extraction seamを解消し、ProtocolからApplication実装への逆依存をGuardで禁止する。既存のProtocol互換re-export shimは削除し、ApplicationからProtocolの定義元を直接参照する。

### Phase 3: Runner分離 — Source / Package / Distribution境界完了、物理Repository未完了

`src/local-runner`を`@awop/runner` workspaceとして自己完結させ、RunnerからControl Plane / Web Entry / `src/shared`へのSource依存を削除した。Runner内部Importは相対参照、Cross-boundary依存は`@awop/protocol/*`だけとし、Package固有の`package.json` / `tsconfig.json` / Buildを持つ。Operation IdentityとHealth DTOはProtocolへ移し、Runtime ConfigurationとLog RedactionはRunnerが所有する。

Build CIではProtocolをnpm tarball化し、Runnerをmonorepo外へコピーしてProtocol tarballだけをInstallした状態でTypecheck / Build / native Swift buildを実行する。さらにnative Runner Host、固定Node.js 24.14.0、Version付きZIP、SHA-256を含むstandalone Distributionを生成・検証する。

正式Release用にはDeveloper ID Application署名、`notarytool` notarization、`stapler`検証を行う手動workflowを持つ。Code Signing Private KeyはGitHubへ渡さず、operator macOS Keychain上のidentity / notary profileを使用する。GitHub Releasesは初期配布入口にせず、最終Artifactは`awop.app`正式配布領域への内部handoffとする。

Install / manual update / uninstall lifecycleもRunner Package内に持つ。signed / notarized Distributionだけを受理し、Version Directoryへのstaging、atomic `current`切替、LaunchAgent登録、state snapshot/migration/rollback、対象Device Credential削除、Server失効確認Portを一つのuser-scope境界にまとめる。更新失敗時は旧Versionと旧stateへ戻し、旧Runnerを自動再起動せず安全停止する。

`installation-composition.ts`は対象Runner BindingからKeychain identityを固定してDevice Credential削除を実Adapterへ接続し、state migratorとServer失効Portを同じLifecycle compositionへ必須依存として束ねる。Keychainの対象Credentialが既に存在しない場合を除き、削除失敗を成功扱いにしない。Server APIやVersion固有migrationを推測せず、Production hostが承認済み実装を明示的に供給する。

この状態ではRunner Sourceを別Repositoryへ移してもimport書換えは不要である。一方、Phase 3全体を完了するには次が残る。

- `awop-runner` Repositoryの物理作成とSource移設
- 独立`package-lock.json`と独立CI
- `@awop/protocol`の外部取得可能な公開Versionへの固定
- Production hostで実Server失効adapterとVersionごとのstate migratorを供給する運用実装（composition境界とKeychain削除adapterは接続済み）
- signed / notarized実Artifactを生成し、`awop.app`から配布・取得・検証する運用確認

Repository作成と実配布運用を完了するまでは、Phase 3全体を完了扱いにしない。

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
