# AWOP-01-06-PROP: Operation Correlation実経路統合

- 状態：BLOCKED
- 優先度：P0
- 見積もり：3人日（AWOP-01-06から未実施ACを移管。W2工数へ二重計上しない）
- 移管元：AWOP-01-06
- 対応要件：`requirements/01-overview.md` 3.2〜3.3、`requirements/09-interface-and-artifacts.md` 15.1・16.1〜16.4
- 依存：AWOP-01-06-D0、AWOP-01-06-D1、AWOP-03-01、AWOP-03-02、AWOP-09-01、AWOP-05-05、AWOP-05-06、AWOP-09-02
- 実行Wave：W12（W7〜W10の実経路実装と、統合Test Fixtureが揃った後）

## 目的

共有Correlation Contextと安全なStructured Logを、既に存在するOperation経路へ接続し、一つのOperationがWeb、Controller、Runnerで同じCorrelationとして観測できる状態にする。

## 対象

- [ ] 既存のWeb Operation入口、Controller ingress、Runner command／session境界で共有Validatorを利用する
- [ ] `requestId`、`taskId`、`executionId`、`operationId`、`sessionId`を、承認済みMessage契約の範囲で同じOperationに関連付ける
- [ ] Web→Controller→Runnerの代表Operationを一つ通す統合Testを追加し、各境界で同じCorrelationを確認する
- [ ] 実経路のStructured Logが共有Validator／安全なProjectionを利用し、Secret、Token、Cookie、Credential、ローカル絶対Path、未加工Payloadを記録しないことを確認する

## 対象外

- API認証、Project Scope、Request／Taskの業務状態遷移の新規設計
- Runner Session、Journal、Durable Command、Heartbeat、OFFLINE／WAITINGの本体実装
- HTTP／WSS Header、Frame、認証Wire形式、Retry／Backoff、TTL、B-08値の未承認状態からの決定
- 共有Validator、Envelope、Operation Identityの再実装
- Release全体のAC Report、他領域の横断E2E

## 受け入れ条件

- [ ] 承認済みのWeb／Controller／Runner実装へ接続し、未検証ContextをDomain処理へ渡さない
- [ ] 代表Operationの統合Testが、Web、Controller、Runnerの各境界で同一Correlationを観測できる
- [ ] 実経路のStructured LogにSecret、Token、Cookie、Credential、ローカル絶対Path、未加工Payloadが含まれない
- [ ] 既存のAPI／認証／Runner Transport／Journalの責任を重複実装せず、未承認Wire仕様を追加しない
- [ ] Summaryに実差分、統合Test、Evidence、未確認事項を記録する

## 検証

- [ ] 対象実装のTypecheck、Lint、Unit／Integration Test
- [ ] Web→Controller→Runner代表経路のCorrelation一致Test
- [ ] 不正／欠落Contextが既存の境界規則に従って副作用前に拒否されることの確認
- [ ] `git diff --check`

## Write Scope

- `src/app/api/projects/[projectId]/requests/route.ts`（既存Request入口からServer側Correlation ContextをControllerへ渡す最小接続だけ）
- `src/control-server/request/request-api.ts`（既存Request／Operation入口のContext引継ぎだけ）
- `src/control-server/request/supervisor/requester-runner-supervisor.ts`（既存Command／Result境界へのContext bindingだけ）
- `src/control-server/request/supervisor/requester-runner-supervisor-contract.ts`（上記Context bindingの契約だけ）
- `tests/unit/awop-01-06-prop-correlation.test.ts`
- `tests/integration/awop-01-06-prop-correlation.test.ts`
- `transport-session.ts`（既存の認証済みSession境界でCorrelationを検証・保持・下流へ引き継ぐ最小接続だけ。Session lifecycleやNetwork実装は変更しない）
- `transport-session-contract.ts`（既存の受理済みMessageへCorrelationを結び付ける内部契約だけ）
- `transport-session-protocol.ts`（既存のMessage検証境界へのCorrelation接続だけ。未承認のHeader／Frame／Wire形式は追加しない）
- `runner-task-ingress.ts`（既存Command／Result処理へ検証済みCorrelationを渡す最小接続だけ）
- `tests/unit/awop-01-06-prop-correlation-runner.test.ts`（RunnerのSession／Command境界におけるCorrelation検証だけ）
- `tests/integration/awop-01-06-prop-correlation-runner.test.ts`（Runnerの受信CommandからResultまでのCorrelation一致だけ）
- `tests/fixtures/awop-01-06-prop-local-loopback/`（test-only Loopback Adapterと固定Correlation入力だけ）
- `tests/unit/awop-01-06-prop-local-loopback.test.ts`
- `tests/integration/awop-01-06-prop-local-loopback.test.ts`

`src/shared/correlation-context.ts` と `src/shared/structured-logging.ts` は再実装・拡張せず利用する。RunnerのSession lifecycle／Network接続／Journal本体、Protocolの共有Wire契約、未承認Wire仕様、Workflow／DB状態遷移は変更しない。承認済み契約をRunnerから利用できない場合は、重複Validatorや独自Wireを実装せず、必要な追加Pathと前提を `partial` Report でCoordinatorへ返す。

## Local Verification Scope

この再開フェーズは、本番HTTP／HTTPS／WSSの代替ではなく、ローカルで既存のControl Plane ValidatorとRunner公開注入境界を結ぶtest-only Loopback Fixtureを作る。Loopbackの成功Evidenceだけで本番のWeb→Controller→Runner実経路ACを完了扱いにせず、未承認のProtocol Schema、Header／Frame、Message配置、外部接続を追加しない。

- `tests/fixtures/awop-01-06-prop-local-loopback/`（Control Plane／Runnerのtest-only Adapterと固定Correlation入力だけ）
- `tests/unit/awop-01-06-prop-local-loopback.test.ts`
- `tests/integration/awop-01-06-prop-local-loopback.test.ts`

既存の共有Validatorは明示注入し、Runner側へValidator実装を複製しない。Raw Payload、Secret、Token、Cookie、Credential、ローカル絶対PathをFixture／Log／Evidenceへ含めず、既存の公開Composition境界以外のruntime Source、Protocol package、package設定、依存Version、Ticket／Summary以外のspec文書は変更しない。追加Pathが必要な場合は実装を広げず `partial` ReportでCoordinatorへ返す。

## 実装メモ

AWOP-01-06は共有基盤の受入で完了している。このTicketは、W7〜W10で各担当Ticketが実装した入口を後から一つの統合経路へ接続する。具体的なPath、Header、Frame、認証、Retry、TTLは、依存Ticketで承認された契約だけを利用する。依存が未完了の間はDispatchしない。
