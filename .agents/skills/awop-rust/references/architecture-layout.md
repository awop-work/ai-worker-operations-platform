# Rust Architecture Layout

この文書は、提供されたArchitecture構成の責務分離と一方向依存をRust向けに置き換えた指針である。Rust固有のmodule、crate、trait、visibility、ownershipを使って境界を表現するが、特定frameworkやcrate採用を要求しない。

Directory／crate分割そのものを目的にしない。System Requirements、Formal Ticket、確定ADR、所有Repositoryの既存構成を優先する。

## 適用順位

1. System Requirements、Formal Ticket、確定ADR
2. 所有Repositoryの `AGENTS.md`、`Cargo.toml`／workspace、既存public contract
3. このArchitecture Layout
4. 一般的なRust慣例

## 1. 共通原則

- HTTP／WSS／CLIなどのTransport adapterは薄くする。
- Applicationはuse caseとworkflow orchestrationを所有する。
- Domainはbusiness invariantとstate transitionを所有する。
- 外部I/OはPort／Traitを介してInfrastructure adapterへ隔離する。
- concrete wiringはComposition Rootで行う。
- domain間のprivate moduleへ直接依存しない。
- `shared`／`common` crateをdumping groundにしない。
- crate分割やtrait追加をArchitecture patternのためだけに行わない。

## 2. 単一crateの推奨責務マップ

小〜中規模backendでは次を基準形とする。

```text
src/
├── transport/
│   ├── http/
│   ├── ws/
│   └── cli/
├── modules/
│   └── <domain>/
│       ├── domain/
│       ├── application/
│       ├── ports/
│       ├── infrastructure/
│       └── mod.rs
├── composition/
├── shared/
├── lib.rs
└── main.rs
```

既存Repositoryでtop-level `domain/`、`application/`、`infrastructure/` が確立している場合は、その構成を維持してよい。重要なのは名前ではなく依存方向と責務Ownerである。

## 3. Workspace / 複数crate構成

compile-time boundaryや独立release／reuseに実益がある場合だけcrateへ分割する。

例:

```text
crates/
├── app/                         # binary / composition root
├── protocol/                    # stable cross-process contract when owned here
├── <domain>/                    # domain + application public API
└── adapters/                    # infrastructure adapters when shared meaning exists
```

次の理由だけではcrateを増やさない。

- file数が増えた
- Layer名を物理的に分けたい
- test mockを作りたい
- Clean Architectureの図と一致させたい

crate境界はcompile dependency、ownership、release、build time、public API maintenanceのコストを伴うため、明確な境界に限定する。

## 4. Dependency方向

基準形:

```text
Transport
    ↓
Application
    ↓
Domain

Application -> Ports / Traits
Infrastructure -> Ports / Traits
Composition -> Transport / Application / Infrastructure
```

重要なのは、InfrastructureがDomainへ逆向きに依存することであり、DomainがDB／HTTP frameworkへ依存することではない。

禁止するもの:

- Domain -> Axum/Actix等のHTTP framework type
- Domain -> SQL client / ORM / query builder
- Domain -> filesystem / network client
- Application -> concrete DB connection生成
- Infrastructure -> Transport handler
- domain A -> domain Bのprivate module
- `shared` -> concrete domain internals

## 5. Transport

Transportは次に限定する。

1. request/message parse
2. authn/authz context取得
3. transport-level validation
4. DTO -> Application command/query変換
5. Application Use Case呼出
6. Application result/error -> response変換

Transportへ置かないもの:

- business invariant
- reusable domain rule
- complex DB query
- cross-domain orchestration
- transaction policyの詳細

`axum::Json`、framework extractor、HTTP status等をApplication／Domain APIへ漏らさない。

## 6. Application

Applicationはoperation単位のuse caseを所有する。

例:

```text
create_task
approve_human_gate
acquire_change_reservation
resume_execution
```

Applicationの責務:

- Domain behaviorを呼ぶ
- Portを調整する
- authoritative stateを必要なboundaryで再読込する
- transaction operation orderを定義する
- workflow invariantを守る
- stableなapplication resultを返す

無関係なoperationを1つの巨大Service structへ集約しない。

## 7. Domain

Domainはbusiness meaningを所有する。

- state transition
- invariant
- domain enum/newtype
- deterministic decision logic
- domain error

Domainに置かないもの:

- DB row
- SQL
- HTTP DTO
- framework context
- raw `serde_json::Value`を前提にしたbusiness logic

外部表現からDomainへ入る前にvalidated typeへ変換する。

## 8. Ports / Traits

Traitはconsumer側の必要能力を表す。

例:

```rust
trait TaskRepository { /* ... */ }
trait Clock { /* ... */ }
trait IdGenerator { /* ... */ }
trait IntegrationEvidenceReader { /* ... */ }
```

原則:

- Application／Domainが必要とする能力として定義する。
- concrete Infrastructure typeをTrait signatureへ漏らさない。
- testabilityだけを理由にevery structへTraitを付けない。
- single implementationでも明確なI/O boundaryならTraitは有効。
- pure helperに不要なTraitを作らない。

## 9. Infrastructure

Infrastructureは外部能力の実装を所有する。

- SQL／ORM／query builder
- filesystem
- network client
- external service SDK
- OS／Keychain／process boundary

責務:

- Portを実装する
- DB row／SDK modelをDomain/Application型へ変換する
- infrastructure errorをtyped errorへ閉じ込める
- lock、query、transaction primitiveを適切な境界で扱う

DB connectionやquery builderをApplicationへ返して続きのqueryを書かせない。

## 10. Composition Root

`main.rs`、`composition` module、startup builder等でconcrete wiringを行う。

- DB pool生成
- Repository adapter生成
- Use Case生成
- Router/Handlerへ注入
- runtime設定

Domain／Applicationからglobal service locatorを引かない。

## 11. Module Visibility

RustのvisibilityをArchitecture boundaryとして使う。

- default privateを基本とする。
- crate内だけ必要なら `pub(crate)` を優先する。
- public APIとして必要なものだけ `pub` にする。
- `mod.rs`／`lib.rs` から明示的に公開surfaceを作る。
- private implementation moduleをconsumerがdeep pathで参照する構造を避ける。

`pub use` はstable facadeに使えるが、無制限なre-exportで内部境界を消さない。

## 12. Cross-domain interaction

別domainとの連携は次を使う。

- Application-level contract
- Event
- Port
- canonical shared type

別domainのRepository implementationやprivate entityへ直接依存しない。

cross-domain transactionが要件上必要な場合は、Application／transaction ownerを明示し、各domainが互いのPersistenceを直接操作する形にしない。

## 13. DTO / Serialization

- `serde` representationはTransport／Persistence boundaryで扱う。
- wire JSON namingをRust内部domain namingへ強制しない。
- request/response DTOとDomain modelを分ける。
- external inputはdeserialize成功だけでbusiness-validとみなさず、Domain/Application validationを通す。

Domain typeに`Serialize`／`Deserialize`を付ける場合も、それがpublic wire contractを暗黙固定しないか確認する。

## 14. Error境界

- Domain Error: invariant／transition failure
- Application Error: use case outcome、permission、stale state等
- Infrastructure Error: DB／filesystem／network failure
- Transport Error Mapping: HTTP/WSS/CLI表現

expected failureに `panic!`、`unwrap()`、`expect()` を使わない。

内部DB error stringやlocal pathをpublic responseへ直接返さない。

## 15. Transaction / Concurrency

- read-then-write invariantはtransaction内でauthoritative stateを再読込する。
- version/CAS/lock等は要件とRepository policyに従う。
- transaction ownerをApplicationかRepository boundaryで明示する。
- transaction handleをDomainへ渡さない。
- Ticketがpersistent workflowを要求する場合、pure plan/resultだけで実装完了扱いにしない。
- concurrent mutationでstale approval／double claim／順序逆転を起こさない。

## 16. Async / Blocking境界

- network／DB等のI/O boundaryをasyncにする。
- `.await` を跨いで不要なmutex guardやtransaction resourceを保持しない。
- blocking filesystem／CPU処理はruntime policyに従って分離する。
- Domain pure logicまで機械的にasync化しない。
- cancellation／timeout semanticsはRepositoryのruntime policyを正本とする。

## 17. Shared / Commonの基準

置いてよいもの:

- Project全体で同じ意味を持つcanonical ID/newtype
- 複数domainで同じcontractとして使うstable primitive
- domain非依存のpure helper

置かないもの:

- 1つのdomainだけのbusiness logic
- concrete SQL/query implementation
- domain固有HTTP client
- import/use pathを短くするためだけに移したtype

迷う場合は所有domainへ置く。

## 18. Test配置

Repository規則を優先する。一般には:

```text
src/modules/<domain>/...          # unit-testable pure/domain logic
/tests                            # public/integration tests when appropriate
```

確認観点:

- Domain: invariant/state transition Unit Test
- Application: fake/mock Portを使うorchestration Test
- Infrastructure: dedicated DB/filesystem Integration Test
- Transport: request/response contract Test
- Concurrency: stale/version/race Test

crate分割やmodule移動のためだけに既存Testを移さない。

## 19. 配置判断表

| 責務 | 配置 |
| --- | --- |
| HTTP/WSS/CLI parse | `transport` |
| Use Case / workflow orchestration | `application` |
| Invariant / state transition | `domain` |
| External capability contract | `ports` |
| DB / filesystem / network | `infrastructure` |
| concrete wiring | `composition` / `main.rs` |
| cross-domain canonical primitive | `shared`（条件を満たす場合のみ） |

既存Directory名が異なる場合は責務で対応付ける。

## 20. Review時チェック

- Transportが薄くApplicationへ委譲しているか。
- Domainがframework／DBへ依存していないか。
- Trait/Portがconsumer側の必要能力を表しているか。
- InfrastructureがDomain/Application型へ安全に変換しているか。
- concrete wiringがComposition Rootへ閉じているか。
- public visibilityが必要以上に広くないか。
- cross-domain private dependencyやcycleがないか。
- `shared`／`common` がdumping ground化していないか。
- authoritative state／permission／versionを必要なmutation boundaryで再読込しているか。
- transaction／async／blocking境界がcorrectnessを壊していないか。
- Ticketが要求するproduction pathまで実際に接続されているか。

要件にないcrate分割、Layer追加、Trait追加、module rename、追加CI gateは、具体的な欠陥がない限り要求しない。

## Rust向け補足の出典区分

module visibility、crate boundary、Trait/Port、`pub(crate)`、`Result`、async／blocking safetyは、元Architectureの責務分離と依存方向をRustへ移植した補足である。元資料がこれらRust APIを直接指定していたとは扱わない。
