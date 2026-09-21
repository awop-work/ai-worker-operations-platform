# AWOP-09-05-C1-I1: Dashboard Integration Confirmation Read／Write契約

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：4人日（AWOP-09-05-C1のWeb実装と重複計上しない）
- 種別：C1 Integration Follow-up
- 対応要件：[04](../../../requirements/04-workflow.md) 7.9、[09](../../../requirements/09-interface-and-artifacts.md) 14.2、16.1
- 対応AC：AC-14
- 親チケット：AWOP-09-05-C1
- 関連親チケット：AWOP-09-05
- 依存：AWOP-09-05-C0-I1、AWOP-09-05-C0、AWOP-04-11-D2（すべて`DONE`）
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/persistence/project-dashboard-read-model.ts`：既存Dashboard Task Read DTOへ、既存のserver-owned Integration Confirmation状態をProject／Task Scope付きで投影する変更だけ
- `src/app/api/projects/dashboard-read/route-serialization.ts`：上記Confirmation Read DTOを既存Dashboardの固定Responseへ安全に変換する変更だけ
- `src/app/api/projects/[projectId]/tasks/[taskId]/integration-confirmation/`：Confirmation候補のReadと、Evidence参照を伴う確認操作の認証・認可・CSRF・入力／Response境界。新規Routeを置く場合はこのDirectory内に閉じる
- `src/control-server/workflow/integration-confirmation-web-operation.ts`：既存`integration-confirmation-contract.ts`、D2の再確認／Evidence／Task lifecycle Portへ接続する必要がある場合の最小Adapterだけ。新しい状態機械や汎用Approval Pipelineは作らない
- `tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts`
- `tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts`
- `tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation-read.test.ts`
- `tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts`
- `tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts`

既存の`integration-confirmation-contract.ts`、AWOP-04-11-D2のWAITING／再確認契約、DashboardのSession／`PROJECT_VIEW`認可、既存CSRF境界、既存Task／Evidence Repositoryを再利用する。Schema／Migration、Web、Runner、Protocol、Remote接続、Map Change Approval、Human Gateの一般操作、Package、共有設定、Ticket、README、`EXECUTION_ORDER.md`、mainは変更しない。既存の安全なWriter／lifecycle Portが不足する場合は、推測した永続化や直接DONE遷移を追加せず、`partial` Reportで不足する所有境界を返す。

## 目的

AWOP-09-05-C1のWeb UIが、既存のControl Plane所有状態を表示し、最新Snapshot／Remote Commitと確認済みEvidenceをサーバー側で再検証する認可済み操作へ接続できる境界を提供する。

## 対象

- [ ] Dashboard Task Read responseへ、Integration Confirmationの状態、候補、必要Evidence、Snapshot／Remote Commitのsafe metadata、次操作をProject／Task Scope付きで返す
- [ ] 認証済みProject MemberのConfirmation Read／Writeを既存の認証・認可・CSRF境界へ接続する
- [ ] Client入力を信頼せず、サーバー側の最新状態で候補、Snapshot、Remote Commit、Evidence、Runner状態、Task状態を再検証する
- [ ] 確認結果を既存D2契約とTask lifecycle／Evidence境界へ接続し、Confirmation後もDONE条件の再検査を経由させる

## 対象外

- Integration ConfirmationのUI／Parser、`src/browser/api-client.ts`以外のWeb変更
- Map Change Approval、汎用Graph Editor、Human Gate一般操作
- Remote取得、Git／GitHub CLI、Runner操作、Credential、Raw Log、完全Diff、Evidence本文の返却
- Evidenceなし、stale Snapshot／Remote Commit、未確認Evidence、越境Project／Task、Offline Runner、CSRF不備、権限外操作からの成功・DONE遷移
- Schema／Migrationや新しいTask状態機械の追加

## 受け入れ条件

- [ ] Dashboard ReadはConfirmation候補、必要Evidence、Snapshot／Remote Commit、現在状態をserver-ownedなsafe metadataだけで返し、Project／Task越境をFail-closedする
- [ ] Confirmation Writeは認証・認可・CSRF・対象Task／Projectを検査し、クライアントが送った旧Snapshot／Remote Commitを再利用せず最新状態を再取得する
- [ ] 確認済みEvidenceがなければ操作を拒否し、Evidence IDだけを参照して本文・Raw Log・秘密情報を返さない
- [ ] stale、候補不一致、Task／Runner状態変更、Offline、Evidence不一致、Version／Concurrency競合を安全な理由Codeで拒否し、直接DONEへ遷移しない
- [ ] Confirmation成功後は既存D2の再確認とDONE条件検査へ接続し、Responseと次の状態がserver-owned結果と一致する

## 検証

- [ ] Unit Test：Read DTO、入力、認証・認可・CSRF、Project／Task Scope、safe metadata、理由Code
- [ ] 専用`awop_test` DB Integration：候補Read、Evidence必須、stale拒否、再確認接続、Read／Write不変性と失敗時のRollbackをskipなしで確認する
- [ ] Offline／未確認Evidence／越境／古いVersion／重複送信／直接DONEの否定Test
- [ ] `npm run db:validate`、対象Typecheck、対象Lint、architecture／file-size check、`git diff --check`

## 実装メモ

Web C1の既存`onConfirmIntegration` callbackはこのTicketのResponse／Write contractへ接続するために利用する。D2の契約が画面へ返す必要のある情報と、Task／Evidenceの実際のRead／Write Portが一致しない場合は、別の状態機械を増やさず不足境界をReportする。

## Coordinator回収記録（2026-09-21、attempt-01）

- `worker-host/worker-1/AWOP-09-05-C1-I1/attempt-01/coordination-report.json`を確認し、`_collect AWOP-09-05-C1-I1`で`REVIEW / partial`として回収した。変更はControl Planeの5 Pathに限定され、focused Ticket Test 7件、対象Lint、repository maintenance typecheck、Prisma schema validation、architecture／file-size check、`git diff --check`が成功している。
- Dashboard Integration Confirmationのserver-owned Read projection、safe serialization、認証・認可・CSRF境界、D2再確認Adapterは実装され、POSTは安全側にfail-closedしている。一方、現行compositionには安全な既存lifecycle Writerがなく、専用`awop_test` DB Integrationとfull checksも未完了のため、Confirmation成功経路を成立させられていない。
- 推測した永続化や直接DONE遷移を追加していない判断は受入境界に適合するが、受入条件は未充足である。`DONE`へ受入せず、Ticketは`IN_PROGRESS`を維持する。lifecycle Writerの所有境界を別の正式Ticketで成立させた後、残るWrite接続と専用DB Integrationを再実行する。
