# ADR 0008: ApplicationとRepositoryの疎結合境界

- 状態: 採用
- 日付: 2026-09-09
- 置換対象: ADR 0001のRepository / Package境界に関する決定

## 背景

ADR 0001では初期実装速度を優先し、Web、Control Server、Local Runner、共有Codeを単一npm Packageへ配置した。同ADRは、WebとRunnerで依存関係の競合が発生した場合にProcessまたはPackage境界を見直すことも定めていた。

実装が進み、Local RunnerはmacOS配布、署名、notarization、Keychain、Git / Worktree、AI CLI、Process制御を所有する一方、Control ServerはNext.js、PostgreSQL、Prisma、Workflow状態を所有する構成になった。両者はBuild、Release、Security、障害範囲が異なるにもかかわらず、現在は単一`package.json`と`src/shared`の直接Importを共有している。

要件上も、Control Serverは管理、Local Runnerはローカル実行を担当する独立したSystem Boundaryであり、Repository構成とProcess分割は要件を満たす範囲で設計時に決定できる。

## 決定

長期的なRepository境界を次の4つとする。

1. `awop-control-plane`: API、Workflow Controller、Domain、Persistence、Prismaを所有する
2. `awop-web`: Next.js UIとBrowser API Clientを所有する
3. `awop-runner`: macOS Local Runner、Native Bridge、Packagingを所有する
4. `awop-protocol`: Browser API / Runner APIのSchema、Envelope、Error、Version規則を所有する

`awop-protocol`はRuntime Serviceではない。Serverの入口は`awop-control-plane`が所有するHTTP / WSS endpointであり、Protocolは各ComponentがBuild時に参照するVersion付き契約である。

物理Repositoryを直ちに4分割せず、次の順で移行する。

1. 現在のSource root間の依存方向をCIで固定する
2. `src/shared`と未抽出のRunner Protocol seamを棚卸しし、通信契約をVersion付きProtocol Packageへ抽出する
3. Local Runnerを独立Repository / Dependency / Release Pipelineへ分離する
4. Frontendの独立Releaseが必要になった時点でWebをControl Planeから分離する

最初にRunnerを分離する。RunnerはユーザーPCへ配布され、Serverと同時Deploymentできず、Server側Dependencyを必要としないためである。

## 現在の依存規則

現在の`src/app`はUIとHTTP API Routeの両方を含むため、物理分割までは`web-entry`境界として扱う。`src/auth/server-bootstrap.ts`はConcrete Dependencyを組み立てる`server-composition`、`src/instrumentation.ts`はNext.js RouteからProcess-owned dependencyを取得する`server-runtime-bridge`として分ける。Web EntryはBridgeを利用できるがComposition Rootを直接参照しない。

`src/local-runner/pairing-client.ts`と`src/local-runner/transport-session-contract.ts`はPath上はRunner配下にあるが、副作用を持たない通信契約であり、Phase 2で`awop-protocol`へ移すまで`runner-protocol`境界として扱う。

```text
server-composition    -> server-composition, control-plane, shared
server-runtime-bridge -> server-runtime-bridge, server-composition, control-plane, shared
runner-protocol       -> runner-protocol, shared
web-entry             -> web-entry, server-runtime-bridge, control-plane, shared
control-plane         -> control-plane, runner-protocol, shared
runner                -> runner, runner-protocol, shared
shared                -> shared
```

`config/architecture-boundaries.json`を機械可読な正本とし、`npm run check:architecture`で違反を拒否する。

越境型依存も通常は拒否する。移行中に残すものだけを`typeOnlyExtractionSeams`へファイル単位で列挙する。現在は、`server-bootstrap.ts`から8つのNext.js API RouteへのRoute dependency型参照と、Runner側3ファイルからControl Plane側`MapChangeSetDraft`への型参照だけを認める。Architecture CheckはRuntime Importへの変更、新しい送信元の追加、解消後に残った未使用Seam、境界未分類のSource Fileを拒否する。

`shared`はApplication間の任意共有場所として使わない。Protocolへ移せないApplication固有処理は、所有するComponentへ配置する。

## Runtime上維持する決定

このADRはADR 0001で定めた次のRuntime責務を変更しない。

- 初期リリースではNext.js Web / Internal APIとWorkflow Controllerを一つのControl Server processで動かす
- Control Serverが正式なWorkflow状態を管理する
- Local RunnerはControl Serverの永続状態を直接変更しない
- Browserは内部APIを通じて操作する
- Local RunnerはSupervisor、AI CLI、Git、Worktree、Testを実行する
- 初期リリースでは状態を変更するWorkflow Controllerを一台だけActiveにする
- Production originは`https://awop.app`とし、別Process / 別RepositoryになってもReverse Proxyで同一Originを維持できる

Process分割はRepository分割と別の判断とする。特にControl Planeを細かなMicroserviceへ分解することはこのADRの目的ではない。

## 理由

### Runnerの独立Releaseを可能にする

RunnerはServerと異なるVersionで利用される。Protocolを明示的にVersion管理することで、Server内部Typeの変更がRunner更新を暗黙に要求する状態を避ける。

### Dependencyを最小化する

RunnerからNext.js、React、Prismaへの不要なDependencyを切り離し、WebからmacOS Native / Process制御へのDependencyを切り離せる。

### Security境界をSource構成にも反映する

Runner Credential、Keychain、Repository Path、AI Provider Credentialを扱うCodeと、Server側DB / Session / Persistenceを扱うCodeの越境Importを禁止する。

### Repository分割を目的化しない

APIとWorkflow Controllerは同じ業務状態とDBを所有するため、同じControl Plane境界へ残す。変更頻度やDeployment都合だけでDomainを分断しない。

## 結果

### 利点

- Local Runnerを独立Build / Releaseできる
- Protocol互換性を明示的に検証できる
- Component固有Dependencyの漏出を防げる
- 将来のRepository分割時にBusiness Logicの大規模書換えを避けられる
- Security Reviewと障害範囲をComponent単位で行いやすくなる

### コスト

- Protocol変更にVersion / Compatibility判断が必要になる
- Repository分割後は複数CI / Release Pipelineの管理が必要になる
- Web、Control Plane、Runnerをまたぐ変更は複数Repositoryの調整が必要になる
- Phase 2およびWeb分離前までは、明示的に管理する少数の型抽出Seamが残る

## 移行Gate

物理分割を行う前に以下を満たす。

- Boundary Checkが既存SourceでPassする
- Protocolへ移す型とApplication内部型を分類できている
- RunnerからControl PlaneへのRuntime Importが存在しない
- Control PlaneからRunner実装へのRuntime Importが存在しない
- 一時的な`MapChangeSetDraft`型抽出Seamを`awop-protocol`へ移して削除する
- Web分離前にRoute dependency型をRoute implementationから抽出する
- Protocol PackageがDB、File System、Keychain、Process起動へ依存していない
- Runnerの独立BuildでNext.js、React、Prismaが不要である
- ServerとRunnerのProtocol Version互換Testを用意する

詳細な構成図と移行順は`docs/architecture/system-architecture.md`を参照する。
