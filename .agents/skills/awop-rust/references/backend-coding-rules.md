# Backend Coding Rules for Rust

この文書は、提供された「コーディングルール的なもの」のBackend節をRust向けにSkill化した規約である。Laravel固有語をRustの境界へ置き換えるが、元資料の「薄いController」「一方向依存」「domain相互依存禁止」「DI」「事前validation」「query logic分離」という意図を維持する。

## 適用順位

1. System Requirements、Formal Ticket、確定ADR
2. 所有Repositoryの `AGENTS.md`、public contract、Cargo/workspace設定
3. このCoding Rule
4. 一般的なRust慣例

別のRust styleを好むだけで既存architectureを変更しない。ReviewではStyleとcorrectnessを分離する。

## 1. 命名

Rust標準慣例を使う。

- directory／module／file／function／variable／parameter: `snake_case`
- struct／enum／trait／error type: `UpperCamelCase`
- constant／static: `SCREAMING_SNAKE_CASE`

API wire nameはDTO／`serde` boundaryで扱い、他言語のcamelCaseをRust内部へ持ち込まない。

## 2. Architectureと依存方向

基本の責務方向は次とする。

```text
HTTP / Transport
      ↓
Application / Use Case
      ↓
Domain
      ↑
Ports / Traits
      ↑
Infrastructure / Persistence adapters
```

Directory名そのものではなく、次の依存原則を守る。

- HTTP/transportはApplication Use Caseを呼ぶ。
- Applicationはdomain behaviorとportを調整する。
- DomainはHTTP framework、DB client、ORM/query builder、transport DTOへ依存しない。
- InfrastructureはApplication/Domainが要求するportを実装する。
- concrete wiringはcomposition rootで行う。

### Domain isolation

- domain間の相互依存を作らない。
- 別domainのprivate internalへ直接依存しない。
- cross-domain interactionは明示Application contract、event、port、必要なcanonical shared typeを使う。
- cyclic module dependencyを責務不明瞭の兆候として扱う。

## 3. HTTP Handlerは薄くする

Handlerの責務は次に限定する。

1. requestの受取・parse
2. authn/authz contextの取得
3. transport-level validation
4. DTOからApplication command/queryへの変換
5. Application Use Caseの呼出
6. result/errorからHTTP responseへの変換

Handlerへ書かないもの:

- domain判断
- reusable business rule
- complex DB query
- cross-domain workflow
- persistence transactionの詳細（architecture上Application/RepositoryがOwnerの場合）

Handlerのtestに大量のDB/domain setupが必要なら責務配置を見直す。

## 4. Application / Use Case

Application layerは1つのbusiness operationを調整する。

- domain logicを呼ぶ。
- repository/portを調整する。
- architectureが割り当てたtransaction operation orderを管理する。
- workflow invariantを守る。
- stableなapplication resultを返す。

HTTP request/response typeをApplication APIへ漏らさない。`CreateTask`、`ApproveHumanGate`、`AcquireChangeReservation` のようにoperation単位にし、無関係なmethodを持つgod-serviceを作らない。

## 5. Domain

Domain layerはbusiness meaningとinvariantを所有する。

- invalid combinationが重要ならraw primitiveよりdomain typeを使う。
- state transitionを明示する。
- framework／DB concernを持ち込まない。
- 可能なlogicはdeterministicにする。
- invalid stateを構築しにくい型を選ぶ。

DB rowや`serde_json::Value`をそのままdomain modelにしない。

## 6. Dependency Injection

外部能力・infrastructure境界はconstructor injectionとtrait/portを使う。

避けるもの:

- hidden global service locator
- domainからDB/network clientの直接生成
- request-scoped serviceのglobal mutable state

ただしceremonyだけのtraitを増やさない。外部dependency、test seam、複数implementation、明示architecture boundaryがある場合にportを作る。

## 7. Routing

- Public APIはversion管理する。
- 基本形は `/api/v1/{module}/{resource}`。既存public contractが別形式ならそちらを優先する。
- routeはdomain/moduleごとにgroupingする。
- すべてのdomain route behaviorを巨大な単一fileへ集約しない。

## 8. Authorization

権限のないoperationを実行する前にauthorizationする。

- middleware/extractor/guardはrequest-wide checkに使える。
- resource-specific authorizationをmiddlewareだけに依存させない。
- state mutationでは要件がstale permission防止を求める場合、authoritative mutation boundaryでcurrent authorizationを再確認する。
- caller supplied role、boolean、projectionだけをauthoritative stateとして信用しない。
- authorizationは実際のProject／resource／operationにbindする。

## 9. Request Validation

business execution前にtransport inputをvalidateする。

Transport validation:

- required field
- format、length、range
- enum
- parseability

Domain/Application validation:

- Project/resource identity
- current version
- allowed state transition
- permission-dependent constraint
- business invariant

Frontend validationをbackend security／consistency boundaryとして扱わない。

## 10. Request / Response DTO

- HTTP inputとoutputは明示DTOを使う。
- Domain modelをwire representationに合わせる必要はない。
- `serde`をboundaryで使う。
- API JSON keyは既存contractがない場合 `snake_case` をcanonicalとする。
- 日時はISO 8601互換形式とし、timezone semanticsを明示する。

## 11. Type

- public/application/domain functionのparameterとreturnは意味のある型を使う。
- validated structで表現できる値を`serde_json::Value`のままbusiness logicへ渡さない。
- stateをraw stringで表すよりenum/newtypeでinvalid valueを防ぐ。
- IDはRepositoryにcanonical newtypeがある場合それを使う。

型定義数を減らすために重要なdomain distinctionを消さない。

## 12. Error Handling

recoverable failureは `Result<T, E>` で扱う。

- expected request/data/infrastructure failure pathで `panic!`、`unwrap()`、`expect()` を使わない。
- test、startup invariant、Repository policy上のlogical impossibilityは例外になり得る。
- callerがoutcomeを区別する必要がある場合、typed domain/application/infrastructure errorを定義する。
- HTTP error mappingはtransport boundaryで行う。
- DB/internal error stringをAPI consumerへ直接返さない。

`thiserror`、`anyhow`等はRepositoryのdependency policyに従う。このSkillは特定crate追加を要求しない。

## 13. Database / Query責務

単純なget/create/update/deleteはdomain-scoped Repository adapterへ置ける。

次はRepository implementation／dedicated query module／persistence adapterへ隔離する。

- join
- non-trivial filter/order
- aggregation
- lock
- DB固有query construction

DomainへORM/query builder/connection typeを漏らさない。上位layerへquery builderを返して操作を継続させず、domain/application recordまたはtyped query resultを返す。

## 14. Transaction / Concurrency

read-then-writeや複数writeの一貫性がcorrectnessに必要ならtransaction boundaryを明示する。

- stale stateでinvalid mutationが起きる場合はtransaction内でauthoritative stateを再読込する。
- concurrent decisionではversion/CAS等を使う。
- Ticketが実際のpersistent workflowを要求する場合、pure plan/helperを返すだけで実装完了扱いにしない。
- invariantを独立transactionへ分断しない。eventual consistencyが仕様ならその契約に従う。

## 15. Async

- 実I/Oのある境界をasyncにする。
- blocking lockを `.await` 越しに保持しない。
- runtime policy上offloadが必要なblocking filesystem／CPU処理をexecutor threadへ直置きしない。
- transaction/client lifetimeをcorrectnessを保つ範囲で短くする。
- cancellation/timeoutはRepository conventionに従う。

## 16. Format / Lint

- `rustfmt` をformatterとする。
- `clippy` をprimary linterとする。
- `rust-toolchain`、workspace lint、CI flagを正本にする。
- broad lint suppressionを避け、必要なallowは最小scopeに理由付きで置く。

Repositoryで利用可能なら次を候補とするが、要件にないCI gateを新設する根拠にはしない。

```text
cargo fmt --check
cargo clippy --all-targets --all-features -- -D warnings
cargo test
```

## 17. 実装時チェック

1. owning domainとFormal Ticketを特定したか。
2. transport DTOとdomain modelを分離したか。
3. Handlerをtransport責務へ限定したか。
4. orchestrationをApplication/Use Caseへ置いたか。
5. business invariantをDomainへ置いたか。
6. real infrastructure boundaryへport/traitを置いたか。
7. DB固有queryをpersistence/query moduleへ隔離したか。
8. mutation boundaryで必要なcurrent state／permission／versionを再確認したか。
9. recoverable failureをtyped `Result` で扱ったか。
10. Repository/Ticketが求めるformat/lint/testを実行したか。

## 18. Review時チェック

- Ticketが要求するproduction workflowまで接続されているか。
- current authoritative state、permission、ownership、versionを必要な境界で再読込しているか。
- Handler／Application／Domain／Persistenceの責務が混ざっていないか。
- dependency directionとdomain isolationを破っていないか。
- caller supplied factをauthorization／state authorityとして信用していないか。
- transactionで守るべきinvariantが分断されていないか。
- concurrent/stale operationを安全に拒否できるか。
- request pathにexpected inputで到達可能なpanicがないか。
- DB typeがdomain/application APIへ漏れていないか。
- async/blocking boundaryがruntime policyに反していないか。

要件にないtrait分割、別module構成、追加CI gate、純粋な命名嗜好は、具体的な欠陥がない限りblockerにしない。

## Rust向け補足の出典区分

`Result<T, E>`、trait/constructor injection、`rustfmt`、`clippy`、`serde`、newtype、transaction/CAS、async safetyは、元資料の設計意図をRustへ移植した補足である。元資料がこれらRust APIを直接指定していたとは扱わない。
