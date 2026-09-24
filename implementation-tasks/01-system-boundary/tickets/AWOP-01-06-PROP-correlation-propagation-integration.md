# AWOP-01-06-PROP: Operation Correlation実経路統合

- 状態：READY
- 優先度：P0
- 見積もり：3人日（AWOP-01-06から未実施ACを移管。W2工数へ二重計上しない）
- 移管元：AWOP-01-06
- 対応要件：`requirements/01-overview.md` 3.2〜3.3、`requirements/09-interface-and-artifacts.md` 15.1・16.1〜16.4
- 依存：AWOP-01-06-D0、AWOP-01-06-D1、AWOP-03-01、AWOP-03-02、AWOP-09-01、AWOP-05-05、AWOP-05-06、AWOP-09-02
- 実行Wave：W12（W7〜W10の実経路実装と、統合Test Fixtureが揃った後）

## 目的

共有Correlation Contextと安全なStructured Logを、既に存在するOperation経路へ接続する。

Correlationは追跡用であり、認証、認可、Project Scope、Execution／Sessionの正当性判定を代替しない。RunnerとControl Planeは送信元が作ったCorrelationそのものを信頼して引き継がず、それぞれの境界で既存の検証済み情報から追跡Contextを組み立てる。

## 2026-09-25 方針確定

現行のControl Plane、Runner、Protocol実装を確認し、次を本Ticketの実装方針として固定する。

- Browser入口のCorrelation用`requestId`はRunnerへ伝播させない。Domain EntityのRequest IDとも混同しない。
- Runnerの追跡情報は、既存Transport／Session境界で検証済みの`taskId`、`executionId`、`operationId`、`sessionId`を利用する。
- RunnerはCorrelationを認証・認可・状態判断へ利用しない。検証済みIDを安全な追跡情報として記録するだけとする。
- Runnerで作成したCorrelation Object自体をControl Planeへ送信しない。
- Result本体へ`executionId`、`operationId`、`sessionId`を重複追加しない。既存のTransport Message／Envelope／Session情報を利用する。
- Control PlaneはResult受信後、保存済みCommand、現在のExecution、Runner Session、Restore Generation等のserver-ownedな正式状態と照合した後、その検証済みIDからCorrelationを組み立てる。
- Correlation専用のProtocol Field、Header、Frame、新しいID、Wire形式を追加しない。
- 不正・欠落・staleの拒否は、既存のTransport、Session、Operation Identity、Result ingress／authorizationの検証を利用し、Correlation専用の拒否規則を重複実装しない。
- Structured Log Sinkの新設、保存Retention、検索Indexは本Ticketでは決めない。既存の安全なProjection／Redaction境界だけを利用する。
- 現在のProduction Task wire完成を本Ticketの開始条件にしない。本Ticketは既存の公開Transport／Composition境界とtest-only LoopbackでCorrelation接続を検証し、Production HTTPS／WSS wire完成のEvidenceとは扱わない。

この方針により、従来の「承認済みProtocol入口またはProduction AdapterとMessage配置の決定待ち」というBlockerは解消した。依存Ticketも完了済みのため、本Ticketは`READY`として着手可能とする。

## 対象

- [ ] Control PlaneのWeb／Controller境界で共有Correlation Validatorと安全なStructured Log Projectionを利用する
- [ ] Runner command／session境界では、既存Transportで検証済みの`taskId`、`executionId`、`operationId`、`sessionId`を安全な追跡情報へ投影する
- [ ] Control PlaneのResult ingressでは、server-ownedな現在状態との照合後にCorrelationを再構成する
- [ ] Browser／ControllerとRunnerで共通して利用できる既存IDの対応を代表OperationのIntegration Testで確認する。Browser入口のCorrelation用`requestId`はRunner一致条件に含めない
- [ ] 実経路のStructured Log／追跡ProjectionにSecret、Token、Cookie、Credential、ローカル絶対Path、未加工Payloadを含めない

## 対象外

- API認証、Project Scope、Request／Taskの業務状態遷移の新規設計
- Runner Session、Journal、Durable Command、Heartbeat、OFFLINE／WAITINGの本体実装
- Correlation用`requestId`のRunnerへの伝播
- Result PayloadへのCorrelation IDの重複追加
- HTTP／WSS Header、Frame、認証Wire形式、Retry／Backoff、TTL、B-08値の未承認状態からの決定
- Protocol共有Wire契約、Envelope、Operation Identityの変更・再実装
- Structured Log Sink、Retention、検索Indexの新規設計
- Production HTTPS／WSS Adapter本体の実装
- Release全体のAC Report、他領域の横断E2E

## 受け入れ条件

- [ ] Control Planeは未検証ContextをDomain処理や成功Logへ渡さず、Result受信時はserver-ownedなCommand／Execution／Session等との既存照合後にCorrelationを作る
- [ ] Runnerは既存Transport／Session検証済みのIDだけを追跡情報へ投影し、Correlationを認可・状態判断の根拠にしない
- [ ] 代表OperationのIntegration Testで、境界間で共通する`taskId`、`executionId`、`operationId`、`sessionId`の対応を確認できる。Correlation用`requestId`をRunnerへ要求しない
- [ ] Result本体やProtocolへCorrelation IDを重複追加せず、既存Message／Envelope／Session情報を利用する
- [ ] 実経路の追跡情報にSecret、Token、Cookie、Credential、ローカル絶対Path、未加工Payloadが含まれない
- [ ] 既存のAPI／認証／Runner Transport／Journal／Result authorizationの責任を重複実装せず、未承認Wire仕様を追加しない
- [ ] Summaryに実差分、Integration Test、Evidence、未確認事項を記録する

## 検証

- [ ] 対象実装のTypecheck、Lint、Unit／Integration Test
- [ ] Control Plane側の正式状態照合後Correlation再構成Test
- [ ] Runnerの検証済みCommand／Session情報から追跡情報を作るTest
- [ ] test-only Loopbackで既存Message／Envelope／Session IDの対応を確認するIntegration Test
- [ ] 不正／欠落Contextが既存の境界規則に従って副作用前に拒否されることの確認
- [ ] Secret、Token、Cookie、Credential、ローカル絶対Path、未加工Payloadを追跡情報へ含めない否定Test
- [ ] `git diff --check`

## Write Scope

### Control Plane

- `src/app/api/projects/[projectId]/requests/route.ts`（既存Request入口からServer側Correlation ContextをControllerへ渡す最小接続だけ）
- `src/control-server/request/request-api.ts`（既存Request／Operation入口のContext引継ぎだけ）
- `src/control-server/request/supervisor/requester-runner-supervisor.ts`（既存Command／Result境界へのContext bindingだけ）
- `src/control-server/request/supervisor/requester-runner-supervisor-contract.ts`（上記Context bindingの契約だけ）
- `src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts`（既存Result検証・再認可後のCorrelation再構成だけ）
- `tests/unit/awop-01-06-prop-correlation.test.ts`
- `tests/integration/awop-01-06-prop-correlation.test.ts`

### Runner

- `src/transport/transport-session.ts`（既存の認証済みSession／Message検証結果を保持する既存境界。新しいWire Fieldは追加しない）
- `src/transport/transport-session-contract.ts`（既存受理済みMessage契約の必要最小限の利用だけ。Protocol Schemaは変更しない）
- `src/transport/transport-session-protocol.ts`（既存Message検証境界の利用だけ。未承認のHeader／Frame／Wire形式は追加しない）
- `src/execution/runner-task-ingress.ts`（Command parseとcurrent Session確認後、検証済みIDを安全な追跡情報へ投影する最小接続だけ）
- `tests/unit/awop-01-06-prop-correlation-runner.test.ts`
- `tests/integration/awop-01-06-prop-correlation-runner.test.ts`

### Loopback

- `tests/fixtures/awop-01-06-prop-local-loopback/`（test-only Loopback Adapterと固定Correlation入力だけ）
- `tests/unit/awop-01-06-prop-local-loopback.test.ts`
- `tests/integration/awop-01-06-prop-local-loopback.test.ts`

`src/shared/correlation-context.ts` と `src/shared/structured-logging.ts` は再実装・拡張せず利用する。Runner側へControl PlaneのValidatorを複製せず、Runnerは既存Transport／Sessionで検証済みのIDだけを追跡Projectionへ利用する。

RunnerのSession lifecycle／Network接続／Journal本体、Protocol packageの共有Wire契約、未承認Wire仕様、Workflow／DB状態遷移は変更しない。追加Pathが不可欠な場合は実装を広げず `partial` ReportでCoordinatorへ返す。

## Local Verification Scope

本Ticketのローカル検証では、既存のControl Plane境界とRunner公開注入境界をtest-only Loopback Fixtureで接続する。Correlation専用Wireを追加せず、既存Message／Envelope／Session情報から同じ追跡IDを再構成できることを確認する。

LoopbackはProduction HTTPS／WSS Adapter自体の動作保証やRelease Evidenceには使用しない。一方、Correlationが新しいWire情報を要求しないことを本Ticketで固定したため、Production Adapterの未実装・未接続を本Ticketの開始Blockerとはしない。

Raw Payload、Secret、Token、Cookie、Credential、ローカル絶対PathをFixture／Log／Evidenceへ含めず、既存の公開Composition境界以外のruntime Source、Protocol package、package設定、依存Versionは変更しない。

## 実装メモ

AWOP-01-06は共有基盤の受入で完了している。本Ticketは既存実装済みのWeb／Controller／Runner境界へ追跡Contextを接続する。

Correlationは権限や状態の正しさを証明するものではない。Runnerは既存Transport検証後の情報を記録し、Control PlaneはResult受信時にserver-ownedな正式状態を再確認してからCorrelationを構築する。具体的なHeader、Frame、認証、Retry、TTL、Structured Log Sinkは本Ticketで新規決定しない。
