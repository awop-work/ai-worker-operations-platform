# AWOP-01-06-PROP: Operation Correlation実経路統合

- 状態：DONE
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

- [x] Control PlaneのWeb／Controller境界で共有Correlation Validatorと安全なStructured Log Projectionを利用する
- [x] Runner command／session境界では、既存Transportで検証済みの`taskId`、`executionId`、`operationId`、`sessionId`を安全な追跡情報へ投影する
- [x] Control PlaneのResult ingressでは、server-ownedな現在状態との照合後にCorrelationを再構成する
- [x] Browser／ControllerとRunnerで共通して利用できる既存IDの対応を代表OperationのIntegration Testで確認する。Browser入口のCorrelation用`requestId`はRunner一致条件に含めない
- [x] 実経路のStructured Log／追跡ProjectionにSecret、Token、Cookie、Credential、ローカル絶対Path、未加工Payloadを含めない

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

- [x] Control Planeは未検証ContextをDomain処理や成功Logへ渡さず、Result受信時はserver-ownedなCommand／Execution／Session等との既存照合後にCorrelationを作る
- [x] Runnerは既存Transport／Session検証済みのIDだけを追跡情報へ投影し、Correlationを認可・状態判断の根拠にしない
- [x] 代表OperationのIntegration Testで、境界間で共通する`taskId`、`executionId`、`operationId`、`sessionId`の対応を確認できる。Correlation用`requestId`をRunnerへ要求しない
- [x] Result本体やProtocolへCorrelation IDを重複追加せず、既存Message／Envelope／Session情報を利用する
- [x] 実経路の追跡情報にSecret、Token、Cookie、Credential、ローカル絶対Path、未加工Payloadが含まれない
- [x] 既存のAPI／認証／Runner Transport／Journal／Result authorizationの責任を重複実装せず、未承認Wire仕様を追加しない
- [x] Summaryに実差分、Integration Test、Evidence、未確認事項を記録する

## 検証

- [x] 対象実装のTypecheck、Lint、Unit／Integration Test
- [x] Control Plane側の正式状態照合後Correlation再構成Test
- [x] Runnerの検証済みCommand／Session情報から追跡情報を作るTest
- [x] test-only Loopbackで既存Message／Envelope／Session IDの対応を確認するIntegration Test
- [x] 不正／欠落Contextが既存の境界規則に従って副作用前に拒否されることの確認
- [x] Secret、Token、Cookie、Credential、ローカル絶対Path、未加工Payloadを追跡情報へ含めない否定Test
- [x] `git diff --check`

## Write Scope

### Control Plane

- `src/app/api/projects/[projectId]/requests/route.ts`（既存Request入口からServer側Correlation ContextをControllerへ渡す最小接続だけ）
- `src/control-server/request/request-api.ts`（既存Request／Operation入口のContext引継ぎだけ）
- `src/control-server/request/supervisor/requester-runner-supervisor.ts`（既存Command／Result境界へのContext bindingだけ）
- `src/control-server/request/supervisor/requester-runner-supervisor-contract.ts`（上記Context bindingの契約だけ）
- `src/control-server/request/supervisor/requester-runner-supervisor.ts`（既存`acceptParsedResult`でのResult検証・再認可後のCorrelation再構成だけ。上記Command側Scopeと同一File）
- `src/control-server/runner-transport/task-transport.ts`（既存一般Task Result ingressの認証・Scope・Command照合後に4 IDを安全な追跡Projectionへ渡す最小接続だけ。C1／C6-R4の配送・受理・状態遷移を変更しない）
- `tests/unit/awop-01-06-prop-correlation.test.ts`
- `tests/integration/awop-01-06-prop-correlation.test.ts`
- `tests/unit/awop-01-06-prop-task-transport.test.ts`
- `tests/integration/awop-01-06-prop-task-transport.test.ts`

### Runner

- `transport-session.ts`（既存の認証済みSession／Message検証結果を保持する既存境界。新しいWire Fieldは追加しない）
- `transport-session-contract.ts`（既存受理済みMessage契約の必要最小限の利用だけ。Protocol Schemaは変更しない）
- `transport-session-protocol.ts`（既存Message検証境界の利用だけ。未承認のHeader／Frame／Wire形式は追加しない）
- `runner-task-ingress.ts`（Command parseとcurrent Session確認後、検証済みIDを安全な追跡情報へ投影する最小接続だけ）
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

## Coordinator Review（attempt-05）

Worker-2の`completed` ReportとRunner実差分を確認して回収した。Runnerの実RepositoryはRoot直下に`runner-task-ingress.ts`とTransport Sourceを持つため、mainから反映したWrite Scopeの旧`src/...`表記を実Pathに訂正してから`_collect`を完了した。差分はRunner ingressへの検証済みIDのローカルProjectionと対象Unit／Integration Testに限られ、Correlation用`requestId`と新Wire Fieldは追加していない。WorkerのRunner Typecheck、対象5 Test、`git diff --check`は成功。ただし前attemptのtest-only Loopback Fixture／Testは現作業Treeに存在せず、Control Plane側の対象Testも存在しない。代表Operationの境界間対応とResult受信後の再構成は未確認である。Runner側の欠けたFixtureを局所的に補った後、Control Plane境界を非重複Scopeで確認するまで本Ticketは`IN_PROGRESS`とし、受入条件をチェックしない。

## Coordinator Review（attempt-06）

Worker-2の`completed` Report、Runner実差分、test-only Loopback Fixtureと対象Testを確認して回収した。既存Message／Envelope／認証済みSessionから4 IDを投影し、Browser入口のCorrelation用`requestId`を要求せず、Result本体へ重複追加しない。Coordinator側でもRunner対象7 Test成功、Tracked差分の`git diff --check`と対象Untracked Fileの末尾空白不在を確認した。Runner側の対象と局所検証だけをチェックした。Control Planeでは現Repositoryに`requester-runner-supervisor-result-ingress.ts`がなく、Resultの受入は既存`requester-runner-supervisor.ts`内で行うため、Write Scopeを同Fileへ訂正した。Web／Controller入口、Resultの正式状態照合後再構成、境界間の統合確認は未実施であり、本Ticketは`IN_PROGRESS`を維持する。

## Coordinator Review（attempt-07）

Worker-1の`partial` ReportとControl Plane差分を確認して回収した。既存Requester SupervisorのResult受入後に`operationId`だけのStructured Log Projectionを返し、Domain EntityのRequest IDをCorrelationへ混入していない。Workerの対象Typecheck、3 Test、Lint、Tracked差分Checkは成功した。ただしこのSupervisorのResultと認可Snapshotには`taskId`／`executionId`／`sessionId`がなく、Ticketの一般Task Result 4 ID再構成はここだけでは成立しない。既存の一般Task経路`src/control-server/runner-transport/task-transport.ts`には認証済みPrincipalのSession、Server所有のTask／Execution、保存済みCommandとの照合がある。C1で作成済み、C6-R4とは結果受理の本体を重複変更しない条件で同Fileの追跡Projectionと専用TestをWrite Scopeへ追加した。Browser入口のCorrelation用`requestId`の正規生成・内部引継ぎも未実装であり、Runnerへ渡さない方針を維持する。対象ACと局所検証が揃うまでTicketは`IN_PROGRESS`。

## Coordinator Review（attempt-08）

Worker-1の`partial` Report、一般Task Result ingressの実差分と対象Testを確認して回収した。既存の認証・Project Scope・Command照合とResult保存の後に、Server所有のTask／Execution、保存済みOperation、認証済みSessionから4 IDの安全なStructured Log Projectionを返す。Projection不能でも受理済みResultは巻き戻さない。Workerの対象4 Test、C1回帰14 Test、局所Typecheck、Lint、差分Checkは成功した。実PostgreSQLは使っていないが、本Ticketの追加処理はResult保存後のProjectionで、既存C1の保存・認可経路を変更していない。Browser入口のCorrelation用`requestId`はDomain Request IDと分け、Serverで確定してControllerへ内部引継ぎする必要がある。Runnerへ渡さず、新Wire・Structured Log Sinkも設けない。Browser／ControllerとRunnerの既存4 ID対応を示す統合Evidenceおよび安全なProjectionの否定Testは未完了。Ticketは`IN_PROGRESS`を維持する。

## Coordinator Review（attempt-09）

Worker-1の`completed` ReportとWeb Route／RequestApi／対象Testの実差分を確認して回収した。Web Routeは認証・Project認可後にServer所有のCorrelation用`requestId`を作り、共有Validatorと安全なStructured Log Projectionを通したContextを`RequestApi.create`へ内部引継ぎする。RequestApiはDomain Request IDの生成とRepository／Audit副作用の前にそのContextを検証する。HTTP応答やRunner WireへCorrelation用`requestId`を載せない。対象8 Test、局所Typecheck、Lint、差分CheckはWorkerのReportで成功した。ただしRunner Loopback Fixtureの固定`taskId`／`executionId`／`operationId`／`sessionId`と、Control Plane Result Integration Testの固定値は異なる。双方の個別Testだけでは同一代表Operationの境界間対応を確認できない。また実経路の追跡ProjectionにSecret／Token／Cookie／Credential／ローカル絶対Path／未加工Payloadを含めない否定Evidenceを対象Testへ明示する必要がある。後続Workerは既存のtest-only Fixtureと対象Testだけで同じ合成IDの対応と否定確認を補い、成功済みの広い検証は繰り返さない。Ticketは`IN_PROGRESS`を維持する。

## Coordinator Review（attempt-10・受入）

Worker-1の`completed` Report、Control Planeの対象Integration Test実File、Runnerのtest-only Loopback FixtureとTestを照合して回収した。両Repositoryの代表Operationは同じ合成`taskId`／`executionId`／`operationId`／`sessionId`を使う。Runnerは既存Command／Session境界を通したProjection、Control Planeは保存済みCommandと現在Execution／Sessionの照合およびResult保存後のProjectionをそれぞれ検証する。Control PlaneのProjectionは合成Secret／Token／Cookie／Credential／ローカル絶対Path／未加工PayloadとBrowser用`requestId`を含まず、Command不一致は保存前に拒否する。Workerの対象3 Integration Test、局所Typecheck、Lint、差分Checkが成功した。attempt-05／06／08／09のRunnerおよびControl Plane対象検証も各変更境界で成功済みであり、attempt-10はTest Fixtureのみの変更なので広い検証を繰り返さない。Test-onlyの両側Integrationを同じ合成Identityで照合したEvidenceであり、Production HTTPS／WSS Adapterの接続証拠ではない。実DBでのResult保存・認可は既存C1境界の担当で、本Ticketはその保存後Projectionのみを追加した。対象ACを確認し、Ticket受入可能と判断した。
