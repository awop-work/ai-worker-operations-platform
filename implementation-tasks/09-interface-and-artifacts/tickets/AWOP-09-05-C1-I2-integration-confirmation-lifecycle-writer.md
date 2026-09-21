# AWOP-09-05-C1-I2: Integration Confirmation lifecycle Writer／production composition

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：4人日（C1-I1のControl Plane Read／Route契約と重複計上しない）
- 対応要件：`requirements/04-workflow.md` 7.9、`requirements/09-interface-and-artifacts.md` 14.2
- 対応AC：AC-02、AC-14
- 親チケット：AWOP-09-05-C1
- 関連追補：AWOP-09-05-C1-I1
- 依存：AWOP-09-05-C1-I1、AWOP-04-11-D2、AWOP-04-11-D3、AWOP-09-05-C0-I1、AWOP-09-05-C0（すべてDONE相当の成果を確認済み）
- 所有Repository：`awop-control-plane`

## 目的

AWOP-09-05-C1-I1が定義したWeb Operationを、Control Planeのserver-ownedなTask／Evidence lifecycleとproduction compositionへ接続し、認証済みConfirmationの成功結果だけを既存のDONE条件再検査へ渡す。

## Write Scope

- `src/auth/server-bootstrap.ts`：既存Prisma compositionからIntegration Confirmationのproduction OperationをRoute dependencyへ公開する接続だけ
- `src/control-server/workflow/integration-confirmation-production-composition.ts`：Task／Execution／Runner／Evidenceのserver-owned Readと、既存D2 evaluator・Task lifecycleを再利用するConfirmation Writerの最小composition。新規状態機械や汎用Approval Pipelineは作らない
- `tests/unit/awop-09-05-c1-i2-integration-confirmation-lifecycle-writer.test.ts`
- `tests/integration/awop-09-05-c1-i2-integration-confirmation-lifecycle-writer.test.ts`

既存の`integration-confirmation-web-operation.ts`、`integration-confirmation-contract.ts`、`TaskStateRepository`／既存Task lifecycle Port、Workflow Evidence Repository、Session／Project認可、Run ControllerのDONE所有境界を再利用する。Schema／Migration、`src/app/`のRoute／Web、Runner、Protocol、Remote取得、Map Change Approval、Human Gate一般操作、AWOP-10-04のRestore差分、Package、共有設定、Ticket、README、`EXECUTION_ORDER.md`、mainは変更しない。既存Portで安全なFact更新またはDONE遷移を成立できない場合、推測した直接DONE・別状態機械・未監査のTask更新を追加せず、partial Reportで不足Portを返す。

## 対象

- [ ] production Auth Server compositionが、C1-I1のIntegration Confirmation Routeへserver-owned Operationを公開する
- [ ] ReadはProject／Task／Execution／Runner／Snapshot／Candidate／確認済みEvidence／Task version／DONE条件を最新状態から取得し、Browser入力を状態根拠にしない
- [ ] Writeは同一の最新状態を再検証し、Evidence、候補、Snapshot／Remote Commit、Runner、Task version、Project Scopeを確認してから既存lifecycleへ渡す
- [ ] Confirmation成功後は既存D2の再確認とDONE条件検査を経由し、全条件が揃った場合だけRun Controller所有のDONE遷移へ進める。未充足なら安全にREVIEWを維持する

## 対象外

- 新しいTask状態機械、DONE条件の意味変更、Schema／Migration
- Browser UI、既存C1-I1 Routeの認証・CSRF境界、RunnerのGit／Remote操作
- Map Change Approval、Human Gate一般操作、Remote Evidence本文・Raw Log・Secretの返却
- AWOP-10-04が所有するRestore／Re-login差分の修正

## 受け入れ条件

- [ ] production compositionから有効なDashboard Integration Confirmation Read／Write Operationが解決され、正しいProject／TaskのGET／POSTだけが到達する。未構成時はfail-closedを維持する
- [ ] POSTは最新Task／Execution／Runner／Evidenceをserver-sideで再取得し、古いTask version、候補不一致、Snapshot／Remote Commit不一致、Project越境、未確認／不足Evidence、Offline、重複／Concurrencyを理由Code付きで拒否する
- [ ] Confirmation結果は既存Task／Evidence lifecycleへtransactionalに接続され、成功時のTask version／Responseがserver-owned結果と一致する。推測した直接DONEやBrowser申告だけのDONEはない
- [ ] 他のDONE条件が未充足の場合はTaskをREVIEWに留め、Integration Confirmation成功を失わず、全条件がserver-side再検査で揃った場合だけ既存Run Controller／Task lifecycleのDONE境界を通る

## 検証

- [ ] Unit Test：production composition、Read／Write state、Project／Task Scope、version／candidate／Evidence／Offline／duplicate拒否、fail-closed
- [ ] 専用`awop_test` DB Integration：正常Confirmation、未確認Evidence、stale version、Remote／Snapshot mismatch、Concurrency／Rollback、DONE条件未充足時のREVIEW維持、全条件充足時のDONE境界をskipなしで確認する
- [ ] `npm run db:validate`、対象Typecheck、対象Lint、architecture／file-size check、`git diff --check`

## 実装メモ

AWOP-09-05-C1-I1のReportで、production compositionに安全なlifecycle Writerが公開されていないことが確認された。既存D2の`IntegrationConfirmationResult`を唯一の判定入力とし、Task versionとProject Scopeをtransaction内で再確認する。既存のTask／Evidence Portで必要なFact更新またはDONE遷移を表現できない場合は、未監査のPrisma直書きで補わず、所有境界をReportする。

## Coordinator回収記録（2026-09-21、attempt-01）

- `worker-host/worker-1/AWOP-09-05-C1-I2/attempt-01/coordination-report.json`を確認し、`_collect AWOP-09-05-C1-I2`で`REVIEW / partial`として回収した。
- production Read compositionとAuth dependency wiring、fail-closedのPOST境界は実装され、専用Unit／Integration相当Test 6件、対象Lint、変更PathのTypeScript diagnostics、`npm run db:validate`、`git diff --check`は成功した。
- 既存`TaskStateRepository`にIMPLEMENTの`integrationConfirmed`をtransactionalに更新する安全なFact-update／lifecycle Writer Portがなく、直接Task更新・推測DONE・未監査状態機械は追加されていない。専用`awop_test`のConcurrency／Rollback／REVIEW／DONE境界検証と`db:generate`（既存generated-client unlink permission error）は未完了である。
- I2は受入せず`IN_PROGRESS`を維持する。IMPLEMENT Fact-update／lifecycle Writer Portを別の正式追補Ticketで成立させ、その受入後にI2 production compositionを再Dispatchして専用DB検証を行う。
