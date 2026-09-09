# ADR 0008: ApplicationとRepositoryの疎結合境界

- 状態: 採用
- 日付: 2026-09-09
- 実装状況更新: 2026-09-10
- 置換対象: ADR 0001のRepository / Package境界に関する決定

## 背景

ADR 0001では初期実装速度を優先し、Web、Control Server、Local Runner、共有Codeを単一Repositoryへ配置した。同ADRは、WebとRunnerで依存関係の競合が発生した場合にProcessまたはPackage境界を見直すことも定めていた。

Local RunnerはmacOS配布、署名、notarization、Keychain、Git / Worktree、AI CLI、Process制御を所有する。一方、Control ServerはNext.js、PostgreSQL、Prisma、Workflow状態を所有する。両者はBuild、Release、Security、障害範囲が異なる。

要件上も、Control Serverは管理、Local Runnerはローカル実行を担当する独立したSystem Boundaryであり、Repository構成とProcess分割は要件を満たす範囲で設計時に決定できる。

## 決定

長期的なRepository境界を次の4つとする。

1. `awop-control-plane`: API、Workflow Controller、Domain、Persistence、Prismaを所有する
2. `awop-web`: Next.js UIとBrowser API Clientを所有する
3. `awop-runner`: macOS Local Runner、Native Bridge、Packagingを所有する
4. `awop-protocol`: Browser API / Runner APIのSchema、Envelope、Error、Version規則を所有する

`awop-protocol`はRuntime Serviceではない。Serverの入口はControl Planeが所有するHTTP / WSS endpointであり、Protocolは各ComponentがBuild時に参照するVersion付き契約である。

Repository分割は次の順で行う。

1. Source root間の依存方向をCIで固定する
2. `src/shared`とRunner Protocol seamを棚卸しし、通信契約をVersion付きProtocol Packageへ抽出する
3. Local Runnerを独立Repository / Dependency / Release Pipelineへ分離する
4. Frontendの独立Releaseが必要になった段階でWebをControl Planeから分離する

最初にRunnerを分離する。RunnerはユーザーPCへ配布され、Serverと同時Deploymentできず、Server側Dependencyを必要としないためである。

## 現在の実装状況

2026-09-10時点でLocal Runnerの物理Repository分離は完了した。

- Runner Source / native bridge / packagingは[`awop-work/awop-runner`](https://github.com/awop-work/awop-runner)が所有する
- Runnerは独立`package.json` / `package-lock.json` / CI / Release Pipelineを持つ
- RunnerのCross-boundary依存は`@awop/protocol`へ限定する
- Protocol Sourceは[`awop-work/awop-protocol`](https://github.com/awop-work/awop-protocol)が所有し、このRepositoryは固定した外部Packageを利用する
- Control Plane Repositoryから`src/local-runner`を削除する
- Control Plane / WebのBuildとRunnerのBuild / Releaseを分離する
- Control PlaneからRunner実装へのSource Importを許可しない
- RunnerからControl Plane / Web / Prisma SourceへのImportを許可しない

したがって、このRepositoryの`config/architecture-boundaries.json`にはRunnerまたはProtocol Source境界を残さない。Runner境界の検証は`awop-runner`、Protocol Package境界の検証は`awop-protocol`の独立CIが所有する。

## 現在の依存規則

このRepositoryのSource依存規則は次の通りとする。

```text
server-runtime-bridge -> server-runtime-bridge, control-plane, shared
web-entry             -> web-entry, server-runtime-bridge, control-plane, shared
control-plane         -> control-plane, shared
shared                -> shared
```

`src/app`はUIとHTTP API Routeの両方を含むため、物理分割までは`web-entry`境界として扱う。`src/auth/server-bootstrap.ts`はControl Plane内部のProcess Composition Moduleとして扱う。`src/instrumentation.ts`はNext.js RouteからProcess-owned dependencyを取得するFramework Bridgeとして`server-runtime-bridge`境界に分ける。

`config/architecture-boundaries.json`を機械可読な正本とし、`npm run check:architecture`で違反を拒否する。

越境型依存も通常は拒否する。現在認める一時Seamは、Control Planeの`server-bootstrap.ts`から8つのNext.js API RouteへのRoute dependency型参照だけである。Web / Control Plane分離前にRoute契約をimplementationから抽出して解消する。

`shared`はApplication間の任意共有場所として使わない。Protocolへ移せないApplication固有処理は所有Componentへ配置する。

## Runtime上維持する決定

このADRはADR 0001で定めた次のRuntime責務を変更しない。

- 初期リリースではNext.js Web / Internal APIとWorkflow Controllerを一つのControl Server processで動かす
- Control Serverが正式なWorkflow状態を管理する
- Local RunnerはControl Serverの永続状態を直接変更しない
- Browserは内部APIを通じて操作する
- Local RunnerはSupervisor、AI CLI、Git、Worktree、Testを実行する
- 初期リリースでは状態を変更するWorkflow Controllerを一台だけActiveにする
- Production originは`https://awop.app`とし、別Process / 別RepositoryになってもReverse Proxyで同一Originを維持できる

Process分割はRepository分割と別の判断とする。Control Planeを細かなMicroserviceへ分解することはこのADRの目的ではない。

## 理由

### Runnerの独立Releaseを可能にする

RunnerはServerと異なるVersionで利用される。Protocolを明示的にVersion管理することで、Server内部Typeの変更がRunner更新を暗黙に要求する状態を避ける。

### Dependencyを最小化する

RunnerからNext.js、React、Prismaへの不要なDependencyを切り離し、Web / Control PlaneからmacOS Native / Process制御へのDependencyを切り離す。

### Security境界をSource構成にも反映する

Runner Credential、Keychain、Repository Path、AI Provider Credentialを扱うCodeと、Server側DB / Session / Persistenceを扱うCodeの越境Importを禁止する。

### Repository分割を目的化しない

APIとWorkflow Controllerは同じ業務状態とDBを所有するため、同じControl Plane境界へ残す。変更頻度やDeployment都合だけでDomainを分断しない。

## 結果

### 利点

- Local Runnerを独立Build / Releaseできる
- Protocol互換性を明示的に検証できる
- Component固有Dependencyの漏出を防げる
- Security Reviewと障害範囲をComponent単位で行いやすくなる

### コスト

- Protocol変更にVersion / Compatibility判断が必要になる
- 複数CI / Release Pipelineの管理が必要になる
- Web、Control Plane、Runnerをまたぐ変更は複数Repositoryの調整が必要になる

## 次の移行Gate

Runner分離後の次のArchitecture移行はFrontend API Client境界である。

- Web EntryがControl Plane内部Moduleを直接利用する箇所を棚卸しする
- Browser向けAPI契約をProtocol / API Client境界として明確化する
- Route Dependency型の一時Seamを解消する
- Webの独立Releaseが必要になった段階で`awop-web` / `awop-control-plane`の物理Repository分離を判断する

詳細な構成図と移行順は`docs/architecture/system-architecture.md`を参照する。
