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
4. FrontendのSourceをControl Planeから切り離し、Browser API Client / HTTP境界を固定する
5. `awop-web` / `awop-control-plane`の物理Repository分離を行う

最初にRunnerを分離する。RunnerはユーザーPCへ配布され、Serverと同時Deploymentできず、Server側Dependencyを必要としないためである。

## 現在の実装状況

2026-09-10時点でLocal RunnerとProtocolの物理Repository分離、およびFrontend / Control PlaneのSource依存境界固定まで完了した。

- Runner Source / native bridge / packagingは[`awop-work/awop-runner`](https://github.com/awop-work/awop-runner)が所有する
- Runnerは独立`package.json` / `package-lock.json` / CI / Release Pipelineを持つ
- RunnerのCross-boundary依存は`@awop/protocol`へ限定する
- Protocol Sourceは[`awop-work/awop-protocol`](https://github.com/awop-work/awop-protocol)が所有し、このRepositoryは固定した外部Packageを利用する
- Control Plane Repositoryから`src/local-runner`とRepository-local Protocol Sourceを削除する
- Control Plane / WebのBuildとRunnerのBuild / Releaseを分離する
- Control PlaneからRunner実装へのSource Importを許可しない
- RunnerからControl Plane / Web / Prisma SourceへのImportを許可しない
- `src/app/api`と`src/instrumentation.ts`をControl PlaneのHTTP Server Adapter / Composition Rootとして分類する
- `src/app`の`api`以外をWeb Entryとして分類し、Control Plane SourceへのSource Importを許可しない
- 旧Route Dependency型の`typeOnlyExtractionSeams`を撤廃する

このRepositoryには現時点で`src/app/api`以外のBrowser UI Sourceがない。そのため既存UIをAPI Clientへ書き換える対象はないが、今後追加するWeb SourceはHTTP API / Browser API Clientを経由しなければArchitecture Checkを通過できない。

したがって、このRepositoryの`config/architecture-boundaries.json`にはRunnerまたはProtocol Source境界を残さない。Runner境界の検証は`awop-runner`、Protocol Package境界の検証は`awop-protocol`の独立CIが所有する。

## 現在の依存規則

このRepositoryのSource依存規則は次の通りとする。

```text
web-entry     -> web-entry, shared
control-plane -> control-plane, shared
shared        -> shared
```

`src/app/api`はNext.js App Router上の配置であってもControl Plane HTTP Adapterであり、`control-plane` rootとして扱う。`src/app`のその他のSourceだけを`web-entry`とする。`src/instrumentation.ts`もNext.js API Routeへprocess-owned dependencyを供給するControl PlaneのComposition Rootとして同じ境界に置く。Architecture checkerは最も具体的なrootを優先するため、`src/app/api`は`src/app`より優先してControl Planeへ分類される。

`src/auth/server-bootstrap.ts`からAPI RouteへのRoute dependency型参照と、API Routeから`src/instrumentation.ts`へのruntime参照は、いずれも同一Control Plane内部参照である。以前の`typeOnlyExtractionSeams`は不要になったため削除し、越境Importの例外許可を残さない。

`config/architecture-boundaries.json`を機械可読な正本とし、`npm run check:architecture`で違反を拒否する。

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

### FrontendをHTTP境界に固定する

Next.jsの物理Directoryだけで責務を判断せず、Browser UIとServer Routeを分けて扱う。`src/app/api`と`src/instrumentation.ts`はServer側Control Planeへ所属させ、Web EntryにはControl Plane SourceをImportさせない。これによりRepository分離前から、FrontendがServer内部実装へ再結合することをCIで防ぐ。

### Repository分割を目的化しない

APIとWorkflow Controllerは同じ業務状態とDBを所有するため、同じControl Plane境界へ残す。変更頻度やDeployment都合だけでDomainを分断しない。

## 結果

### 利点

- Local Runnerを独立Build / Releaseできる
- Protocol互換性を明示的に検証できる
- Web EntryからControl Plane Sourceへの再結合をCIで拒否できる
- Component固有Dependencyの漏出を防げる
- Security Reviewと障害範囲をComponent単位で行いやすくなる

### コスト

- Protocol変更にVersion / Compatibility判断が必要になる
- 複数CI / Release Pipelineの管理が必要になる
- Web、Control Plane、Runnerをまたぐ変更は複数Repositoryの調整が必要になる

## 次の移行Gate

残るArchitecture移行は`awop-web` / `awop-control-plane`の物理Repository分離である。

- `awop-control-plane`へ`src/app/api`、`src/auth`、`src/control-server`、`src/instrumentation.ts`、Prisma、Server側Build / Test / Migrationを移す
- `awop-web`へBrowser UI、Browser API Client、Web固有Build / Test / Releaseだけを置く
- Browser API契約は`awop-protocol`のBrowser向け契約を参照し、Repository間でSourceを共有しない
- Production origin `https://awop.app`、Session Cookie、CSRF、Origin検証の要件を維持する
- Repository分離をRuntime Process分割やMicroservice化と同一視しない

詳細な構成図と移行順は`docs/architecture/system-architecture.md`を参照する。
