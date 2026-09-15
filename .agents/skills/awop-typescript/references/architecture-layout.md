# TypeScript Architecture Layout

この文書は、提供されたArchitecture構成の「薄いadapter」「domain単位のmodule」「transportとbusiness logicの分離」「一方向依存」「sharedの乱用禁止」という意図をTypeScript向けに置き換えた指針である。

Directory名を絶対規則にはしない。既存Repositoryの構成・System Requirements・Formal Ticket・確定ADRを優先し、既存Pathを機械的に移動するためには使わない。

## 適用順位

1. System Requirements、Formal Ticket、確定ADR
2. 所有Repositoryの `AGENTS.md`、既存public contract、現在のDirectory構成
3. このArchitecture Layout
4. 一般的なTypeScript／Next.js慣例

## 1. 共通原則

- Route／HTTP／WSSなどのadapterは薄くする。
- business operationの調整はApplicationへ置く。
- business invariantとstate transitionはDomainへ置く。
- DB／filesystem／external APIなどはInfrastructureへ隔離する。
- transport DTOとdomain/application modelを同一視しない。
- domainごとのprivate implementationへ別domainから直接importしない。
- `shared` は本当に複数domainで同じ意味を持つものだけに使う。
- architecture patternを満たすためだけに空Layer、interface、wrapperを増やさない。

## 2. Next.js / Webの推奨責務マップ

新規構成を設計する場合の基準形は次とする。

```text
src/
├── app/                         # route/page/layout/route adapter
├── modules/
│   └── <domain>/
│       ├── ui/                  # React components/hooks/form state
│       ├── remote/              # fetch/API client/query serialization
│       ├── contracts/           # request/response schema, DTO, errors
│       ├── model/               # UI/domain model, mapping, pure logic
│       └── index.ts             # domain public facade when useful
└── shared/                      # genuine cross-domain primitives only
```

### `app`

- route、page、layout、metadata、route-level compositionを所有する。
- reusable domain logicを置かない。
- route adapterからdomain moduleのpublic boundaryを呼ぶ。
- Next.js Server／Client境界は `awop-nextjs` の規則を優先する。

### `modules/<domain>/ui`

- React Component、Hook、form state、browser interactionを所有する。
- HTTP transportやDB concernを直接持たない。

### `modules/<domain>/remote`

- fetch、query serialization、HTTP error decode、DTO transportを所有する。
- React state、Prisma、filesystem、server workflowを持たない。

### `modules/<domain>/contracts`

- request／response DTO、runtime schema、stable error shape、date/null conventionを所有する。
- wire contractをComponent内部へ散らさない。

### `modules/<domain>/model`

- transportから独立したFrontend model、mapper、pure transformationを所有する。
- renderingやnetwork I/Oを持たない。

## 3. TypeScript Server / Control Planeの推奨責務マップ

新規backend moduleでは次を基準形とする。

```text
src/
├── transport/
│   ├── http/
│   └── ws/
├── modules/
│   └── <domain>/
│       ├── application/         # use case / workflow orchestration
│       ├── domain/              # invariant / state transition / domain types
│       ├── ports/               # external capability contracts
│       ├── infrastructure/      # Prisma / filesystem / external adapters
│       ├── presenters/          # application/persistence -> transport DTO
│       └── index.ts             # public facade when useful
├── composition/                 # concrete wiring / startup composition
└── shared/                      # canonical cross-domain primitives only
```

既存 `awop-control-plane` のように `src/control-server/<capability>/...` が確立しているRepositoryでは、このtreeへの大規模renameを要求しない。各既存Pathが上記のどの責務を持つかを対応付け、依存方向と責務分離を適用する。

### Transport

- request／message parse
- auth context取得
- transport-level validation
- Application command/queryへの変換
- Application result/errorのHTTP/WSS response化

Transportにdomain判断、複雑なquery、transaction orchestrationを置かない。

### Application

- 1つのbusiness operation／workflowを調整する。
- DomainとPortを呼ぶ。
- System Requirementsが要求するauthoritative re-read、operation order、transaction boundaryを調整する。
- HTTP framework typeをApplication APIに漏らさない。

### Domain

- business invariant、state transition、meaningful typeを所有する。
- HTTP、Prisma、filesystem、external SDKへ依存しない。
- 可能な処理はdeterministicなpure logicにする。

### Ports

- Application／Domainが必要とする外部能力を表す。
- Persistence、clock、ID generation、external service等のreal seamに限定する。
- testのためだけのceremony interfaceを大量に作らない。

### Infrastructure

- Prisma、SQL、filesystem、network client、external SDKを所有する。
- DomainへDB row／Prisma typeを漏らさない。
- Portが要求するstable valueへ変換して返す。

### Presenters

- Application／Persistence outputをpublic DTOへ変換する。
- persistence modelをそのままpublic APIへ返さない。

### Composition

- concrete implementationの生成・wiringを行う。
- DomainやApplicationからconcrete infrastructureを直接生成しない。

## 4. Dependency方向

論理依存は次を基準にする。

```text
Transport / UI
      ↓
Application
      ↓
Domain

Application -> Ports
Infrastructure -> Ports
Composition -> Transport / Application / Infrastructure
```

Webでは次を基準にする。

```text
app -> modules/<domain>/public boundary
ui -> model / contracts
remote -> contracts
model -> pure/shared contracts only
shared -X-> concrete domain internals
```

禁止するもの:

- Domain -> Transport
- Domain -> Prisma / DB client / HTTP client
- shared -> concrete domain private implementation
- Client Component -> server-only implementation
- public API -> persistence row直接返却
- domain A -> domain Bのprivate fileへのdeep import

`import type` であっても、architecture上禁止されたprivate dependencyを正当化しない。

## 5. Public Facade

Domain moduleにpublic boundaryが必要な場合は `index.ts` 等で明示する。

- external consumerがprivate implementation pathへ依存しないようにする。
- barrel exportを無制限に広げない。
- cyclic importを隠すためのbarrelにしない。

小規模moduleではpublic facade自体が不要なこともある。抽象Patternのためだけには追加しない。

## 6. Sharedの基準

`shared`へ置く候補:

- Project全体で意味が同じcanonical ID/value object
- 複数domainが同じcontractとして使うstable primitive
- domain非依存のpure utility

`shared`へ置かないもの:

- 1つのdomainだけのbusiness rule
- import pathを短くするためだけに移したlogic
- concrete feature UI
- Prisma Repository implementation
- domain固有API client

迷う場合は所有domainへ置く。

## 7. 外部入力と型境界

- HTTP、JSON、DB JSON、environment、external API responseは `unknown` からvalidateする。
- runtime schemaとTypeScript typeを対応させる。
- unchecked castだけでtrust boundaryを越えない。
- DTO、Domain model、UI state、DB recordを同一型として使い回さない。
- `any` をarchitecture boundaryの逃げ道にしない。

## 8. Transaction / Authoritative State

- read-then-writeの整合性が必要なmutationは、正本のstateをmutation boundaryで再確認する。
- caller supplied boolean／role／version／snapshotをauthoritative stateとして扱わない。
- Ticketがpersistent workflowを要求する場合、pure helper／plan objectを返すだけで完了扱いにしない。
- transactionで守るinvariantを複数の独立writeへ分断しない。

## 9. 配置判断表

| 責務 | Web | Server |
| --- | --- | --- |
| Route / request adapter | `app` | `transport` |
| React UI / Hook | `modules/<domain>/ui` | 対象外 |
| HTTP client | `modules/<domain>/remote` | `infrastructure` |
| Wire schema / DTO | `contracts` | `transport` またはpublic contract boundary |
| Pure mapping / model | `model` | `domain` / `presenters` |
| Workflow orchestration | routeへ置かない | `application` |
| Business invariant | modelへ必要最小限 | `domain` |
| External capability interface | 必要時domain boundary | `ports` |
| Prisma / SQL / filesystem | 持たない | `infrastructure` |
| DTO presentation | remote/model boundary | `presenters` |

既存RepositoryのDirectory名が異なる場合は、名前ではなく責務で対応付ける。

## 10. Test配置

Repository既存規則を優先する。一般には次を分離する。

- Domain／pure mapper: Unit Test
- Application orchestration: Unitまたはfocused integration
- Infrastructure／DB: dedicated Integration Test
- HTTP route: transport contract Test
- Browser interaction: browser/runtime Test

Directory treeを揃えるためだけに既存Testを移動しない。

## 11. Review時チェック

- adapterが薄く、business logicが適切なOwnerへ置かれているか。
- domain private implementationを別domainが直接importしていないか。
- transport DTO、domain model、DB recordが混同されていないか。
- Domainがframework／DBへ逆依存していないか。
- InfrastructureがPort境界を迂回してApplication stateを直接変更していないか。
- `shared` がdumping ground化していないか。
- caller supplied factをauthoritative stateとして信用していないか。
- Ticketが要求するproduction pathまで接続されているか。
- architecture変更が単なる好みではなく、具体的な保守性・correctness・dependency問題を解決しているか。

要件にないDirectory rename、interface追加、Layer追加、crate/package分割、追加CI gateは、具体的な欠陥がない限り要求しない。
