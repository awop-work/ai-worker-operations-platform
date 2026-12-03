# AWOP-09-03-C0-I1: Project Dashboard Read Projection API

- 状態：DONE
- 優先度：P0
- 見積もり：5人日（C0の既存Web実装と重複計上しない）
- 種別：C0 Integration Follow-up
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.2、15.1、16.1
- 対応AC：AC-03、AC-04、AC-07、AC-08、AC-14、AC-18
- 親チケット：AWOP-09-03-C0
- 関連親チケット：AWOP-09-03
- 依存：AWOP-09-01
- 受入依存：AWOP-09-03-C0-I6、AWOP-09-03-C0-I7（Production Build import解決）
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/app/api/projects/route.ts`（参加Project一覧GETの新規Routeだけ）
- `src/app/api/projects/[projectId]/dashboard/route.ts`（Project Dashboard／Task BoardのRead-only GET新規Routeだけ）
- `src/app/api/projects/[projectId]/tasks/[taskId]/route.ts`（Task DetailのRead-only GET新規Routeだけ）
- `src/app/api/projects/dashboard-read/`（上記Routeの入力検証、Read Model変換、Response serializerを新規Fileとして置く場合だけ）
- `src/control-server/persistence/project-dashboard-read-model.ts`（既存Persistence／Domain Read Modelを組み合わせるRead-only projectionだけ）
- `src/auth/server-bootstrap.ts`（Dashboard Read Routeをprocess-owned Compositionへ接続する最小変更だけ）
- `tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts`
- `tests/integration/awop-09-03-c0-i1-project-dashboard-read.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-03-C0-I1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

既存のRequest／Contract／Approval／Role／Audit Route、既存Read Modelの業務規則、Task状態遷移、Queue／Claim／Lease／Reservationの状態変更、Schema／Migration、Protocol、Runner、Web、`package.json`、共有設定、既存Test、Ticket status、README、EXECUTION_ORDER、mainは変更しない。上記の既存Read Model／Domain Portだけでは必要な投影を構成できない場合は実装を拡張せず、`partial` Reportで不足する境界を返す。

## 目的

AWOP-09-03-C0のWeb画面が、Session CookieとProject Scopeを保ったまま、既存Control PlaneのRead ModelからProject一覧、Dashboard、Task Detailを取得できるようにする。

## 対象

- [ ] `/api/projects`で現在のApplication Sessionに紐づくActive MembershipのProject IDと表示名だけを返す
- [ ] `/api/projects/:projectId/dashboard`でProject、Task Board、Runner、Human GateのRead-only Projectionを返す
- [ ] `/api/projects/:projectId/tasks/:taskId`で対象Projectに束縛したTask Detail Projectionを返す
- [ ] Taskの状態、内部工程、Assignee、Task Group、依存、Queue、競合、WAITING、Runner、Human Gate、Artifact、Validation、操作状態、Cancel後整理の安全な表示情報を既存Read Modelから投影する

## 受け入れ条件

- [ ] 未認証、未参加Project、Project越境Task、存在しないTaskは既存の存在秘匿／Unavailable境界で拒否し、他ProjectのEntityを推測できない
- [ ] Responseの`projectId`、Taskの`projectId`、Task ID、Project一覧が認証SessionとProject Scopeへ一致し、Scope不一致または不正なRead ModelはFail-closedになる
- [ ] ResponseはAWOP-09-03-C0 Web adapterの契約（`projects`、`project`、`tasks`、`runners`、`humanGates`、`updatedAt`およびTaskの表示項目）に一致し、画面側で再計算しない
- [ ] GETはTask、Execution、Queue、Claim、Lease、Reservation、Human Gate、Artifact、Auditその他の状態を変更しない
- [ ] 絶対Path、Raw Log、Command出力、Credential、Token、Secret候補などControl Serverから公開しない情報をResponseとErrorへ含めない
- [ ] `/api/projects/:projectId/dashboard`とTask DetailのProject／Task Scope、Runner／Human Gate／Artifact／Validationの結合を専用Unitと専用`awop_test` DB Integrationで検証する

## 検証

- [ ] Unit Test：Session／Membership／Project Scope、Response serializer、Task状態別Projection、Fail-closed、不開示境界
- [ ] Integration Test：専用`awop_test` DBでProject一覧、Dashboard、Task Detailの正常系と未参加／越境／不在の否定系をskipなしで検証する
- [ ] `npm run db:validate`
- [ ] 対象Typecheck、対象Lint、`git diff --check`

## Coordinator開始ゲート（2026-09-16）

- AWOP-09-01、AWOP-03-06〜AWOP-03-08、AWOP-04-01〜AWOP-04-03、AWOP-04-05、AWOP-05-09、AWOP-07-08、AWOP-08-05、AWOP-08-06のRead Model／Contract依存は受入済みである。未完了のAWOP-04-04／04-06／04-07は本Ticketの表示投影依存ではない。
- AWOP-09-03-C0のWeb Worker Reportは、Web差分と局所Validationを完了した一方、現行Control Planeに3つのDashboard Read EndpointがなくLive API確認を完了できない`partial`である。C0のWeb Write Scopeを変更せず、このTicketで不足するControl Plane境界だけを補う。
- AWOP-06-06は`src/control-server/task-assignment/**`を所有しているが、本TicketのRead-only persistence／API Scopeとは重複しない。既存のRequest／Contract／Role／Audit Route差分とも重複させない。
- 新しい業務状態、状態変更、Schema／Migration、権限判定の再実装は行わず、既存のApplication Session、`PROJECT_VIEW`認可、Project List Read Model、Task／Runner／Human Gate／Artifact／Validationの受入済みRead境界を組み合わせる。
- `local-test-db`で専用Integrationを実行できることを確認したうえで、`none`／`control-plane`でDispatchする。環境プロファイルの実行事故はTicketをBLOCKEDへ変更する根拠にしない。

## 実装メモ

Project一覧はMembershipを認証キーとして扱い、URLのProject IDだけで認可しない。DashboardとTask Detailは同じ`PROJECT_VIEW`／Project Context境界を使い、Taskの表示状態、Queue順、競合、再開可否、Cancel後処理の判定をUIや新Projectionで再計算しない。C0のWeb adapterが想定するPayloadを満たせない既存Read Modelがある場合は、推測値やダミー値で埋めずCoordinatorへ返す。

## Coordinator継続記録（2026-09-16）

- attempt-02の`partial` Reportを回収した。Project一覧／Dashboard／Task Detail、Session／`PROJECT_VIEW`／Project Scope、Fail-closed serializer、WAITING実行の投影と専用Unitは確認できた。
- Coordinator側で専用loopback `awop_test`のIntegrationを実行し、1 passed／0 failed／0 skipped（Project一覧、Dashboard結合、Task Detail、越境・不在否定系、Read-only不変性）を確認した。接続値・Credentialは記録していない。
- TaskGroup表示名およびoperation／cancel-cleanupの既存Read境界は依然として存在せず、I1の対象ACは未完了である。I1は`IN_PROGRESS`を維持し、C0のLive API再確認だけを並行して進める。`partial`を`DONE`へ繰り上げない。

## Coordinator継続ゲート（2026-09-16）

- 現行schemaのTaskGroupにはID、Project、Plan、Contract Version、status、versionしかなく、表示名を安全に投影する既存境界は確認できない。operation／cancel-cleanupについても、既存の受入済みRead Model／Domain Portに公開境界がない。
- 本I1のWrite Scopeは新しい業務状態、Schema／Migration、Domain判定の追加を禁止しているため、推測値やnullのままの不足を完了扱いにせず、同一Ticketのretryもこの前提が解消するまで行わない。既存Read境界を提供する正式な上流成果が揃った時点で、I1の不足ACと専用Integrationを再確認する。
- これはWorker環境や`local-test-db`の実行事故ではないため、I1を`BLOCKED`へ変更せず`IN_PROGRESS`で保持する。

## Coordinator上流依存の進行（2026-09-16）

- operation／cancel-cleanupのRead境界を将来確認できるようにする上流経路として、AWOP-04-08→AWOP-07-11の依存を確認した。最初の未完了依存AWOP-04-06-D0を`none`／`control-plane`でWorker-2のattempt-01へDispatch済み。
- I1のWrite Scope外へ業務状態、Schema／Migration、Domain Portを追加するretryは行わず、I1は不足境界の提供後に再確認する。

## Coordinator開始ゲート（2026-09-18、I2／I3／I4／I5受入後）

- I2（Task Group display binding）、I3（Operation／Cancel cleanup Read）、I4（Production display producer）、I5（Production Task Group creation）はすべて`DONE`として、専用DB／局所Validation／Control Plane CIを確認済みである。I1のRead-only Route／serializer／projection Write Scopeと、I2〜I5のPersistence／producer／creation Scopeは重複しない。
- C0 Webの既存差分はWeb親PR #7に集約済みであり、I1はControl PlaneのProject一覧、Dashboard、Task Detail APIだけを所有する。Schema／Migration、既存Domain状態変更、Web、Runner／Transport／Protocol、認可の再実装は行わない。
- I1のSession／Membership／Project Scope、Read Model結合、Fail-closed、不開示境界、専用`awop_test` Integration、対象Typecheck／Lint／`db:validate`／`git diff --check`と親PR #57 CIを受入条件として確認する。以上によりI1を`READY`へ昇格し、C0 Web再確認、C1／C2、親受入はI1完了まで保留する。

## Coordinator Dispatch（2026-09-18、attempt-03）

- I2／I3／I4／I5を`DONE`として、既存C0 Web adapterのRead contract、C0-I1のAPI／Read Model専用Write Scope、親PR #57のControl Plane基盤を再確認した。I1を`READY`から`IN_PROGRESS`へ遷移させ、`none`／`control-plane`でWorker-2へattempt-03をDispatchした。
- I1はProject一覧、Dashboard、Task DetailのSession／Membership／Project Scope付きRead-only API、serializer、Fail-closed／不開示境界と専用DB Integrationだけを対象とする。I2〜I5のPersistence／producer／creation、Schema／Migration、Web、Runner／Transport、Protocol、既存業務状態変更は変更しない。
- Report、実差分、専用`awop_test` Integration、対象Validation、親PR #57 CI、Traceabilityを突合するまでI1を受入せず、C0 Web再確認、C1／C2、親AWOP-09-03の完了判定を保留する。

## Coordinator Report回収（2026-09-18、attempt-03）

- Runtime Rootの`worker-host/worker-2/AWOP-09-03-C0-I1/attempt-03/coordination-report.json`を確認し、I1 Write Scope内のProject一覧、Dashboard、Task Detail Read API、Session／Project Scope、Fail-closed serializer、Task Group／operation／cleanup projectionとComposition接続を回収した。`_collect AWOP-09-03-C0-I1`の結果は`REVIEW / partial`で、Worker-2はIDLEへ戻った。
- Source／test TypeScript、対象Lint、I1 Unit 6/6、`db:validate`、architecture／file-size、`git diff --check`は成功した。Worker側の専用`awop_test` IntegrationはDB未提供、`db:generate`はmanaged filesystemの既知EPERMで未完了だった。
- Coordinatorが同一最終Snapshotで専用`awop_test`へ接続し、migrationの保留なしを確認したうえでI1 Integrationをskipなし1/1 passとして実行した。Project一覧、Dashboard／Task Detail結合、Project／Task Scope、不変性を確認した。したがって専用DB Evidenceは補完済みだが、Worker outcomeは`partial`であり、I1の受入判定は保留する。

## Coordinator retry Dispatch（2026-09-18、attempt-04）

- attempt-03のWorker側DB未実行を同一Ticketの再確認対象として、既存I1差分とWrite Scopeを保持したまま`none`／`control-plane`でWorker-2へattempt-04をDispatchした。Report、実差分、同一Snapshotの専用DB Evidence、親PR #57のrequired CI gate、Traceabilityを突合するまでI1を`DONE`へ変更しない。
- I1受入前はC0 WebのLive API再確認、C1／C2、親AWOP-09-03の完了判定を保留する。

## Coordinator Report回収（2026-09-18、attempt-04）

- Runtime Rootの`worker-host/worker-2/AWOP-09-03-C0-I1/attempt-04/coordination-report.json`を確認し、既存I1の9 Path、Unit 6/6、TypeScript、対象Lint、`db:validate`、architecture、file-size、`git diff --check`の再確認結果を回収した。`_collect AWOP-09-03-C0-I1`の結果は`REVIEW / partial`で、Worker-2はIDLEへ戻った。
- Worker側の専用`awop_test` Integrationはlocal PostgreSQL未提供で未実行だったが、Coordinatorはattempt-03と同じ最終Snapshotで1/1 pass（skipなし）を確認済みである。したがってDB Evidenceは補完済みだが、Worker outcomeが`partial`のためI1は受入せず、required CI gateも親PRへのI1統合後に確認する。

## Coordinator retry Dispatch（2026-09-18、attempt-05）

- attempt-04で実差分と局所Validationが変わっていないことを確認し、同じ正式Ticketを`none`／`control-plane`でWorker-2へattempt-05として再Dispatchした。DB未提供を業務Blockerへ変更せず、I1の実差分、専用DB Evidence、親PR #57のCIを受入判定へ揃える。
- attempt-05のReportとrequired CI gateを確認するまでC0 Web、C1／C2、親AWOP-09-03の完了判定を保留する。

## Coordinator Report回収・最終Snapshot再確認（2026-09-18、attempt-06〜attempt-08）

- attempt-06はTicket PathをSession Hostが現在の07-12 Worktreeから解決できず、attempt-07はHostのCodex初期化で実装前に`exec_error`となった。いずれも製品差分または外部Prerequisite不足ではないため、`_block`は行わず同じTicketを`IN_PROGRESS`のまま再Dispatchした。
- attempt-08のReportを確認し、変更PathはI1 Write Scope内の9 Path（Project／Dashboard／Task Detail Route、Read input／serializer、Read Model、Composition、Unit／Integration Test）である。NodeNextのcompiled testで解決できない同一ディレクトリimportを`.js`指定へ修正し、Task `internalStage: null`の安全な投影とUnit検証を確認した。
- Worker側の`db:validate`、compiled Unit 6/6、Typecheck、ticket-scoped Lint、`git diff --check`は成功した。Worker環境ではDB未接続だったが、Coordinatorが同じ最終Snapshotで専用loopback `awop_test` Integrationを1/1 pass、0 fail、0 skipとして実行した。接続値・Credentialは記録していない。
- I1の追加差分をGroup BranchでCommit `6de64d5`、`8ce427b`へ集約し、親Control Plane PR #57のBranchへCherry-pickした。PR #57の現行Headは`7351bf9`で、required CIは実行待ちである。
- I1は実差分、AC、専用DB Evidence、required CI green、Traceabilityを最終突合するまで`IN_PROGRESS`／未受入とする。C0 Webの再確認、C1／C2、親AWOP-09-03の完了判定も保留する。

## Coordinator CI再確認（2026-09-18、PR #57 Head 7351bf9）

- PR #57のrequired Control Plane CI run `35323498464`を確認した。Architecture、file-size、Lint（既存warning 2件・error 0）、Typecheck、全体Unit（fail 0）は完了したが、最後の`build:web`がNext.js 16.3.4／Turbopackの`there must be a path to a root`内部エラーで終了した。
- 同じCI runを失敗Jobだけ再実行したが、同じTurbopack内部エラーで終了した。これはI1のAC／実差分の受入Evidenceではなく、PR #57 required gate未達であるため、I1を`DONE`へ変更せず、C0 Web／C1／C2／親AWOP-09-03も完了扱いにしない。
- 既存実装差分と専用`awop_test` 1/1 passは保持する。次の受入は、PR #57の同一Headでrequired CIがgreenになるか、または原因に対するWorkerのTicket内修正とその再検証が完了した後に行う。

## Coordinator Report回収（2026-09-18、attempt-05）

- Runtime Rootの`worker-host/worker-2/AWOP-09-03-C0-I1/attempt-05/coordination-report.json`を確認し、I1の9 Path、compiled Unit 6/6、TypeScript、integration TypeScript diagnostics、`db:validate`、対象Lint、architecture／file-size、`git diff --check`の成功を回収した。`_collect AWOP-09-03-C0-I1`の結果は`REVIEW / partial`で、Worker-2はIDLEへ戻った。
- 専用`awop_test` DB IntegrationはWorker環境で未実行だったが、Coordinatorは同じ最終Snapshotで1/1 pass（skipなし）を既に確認済みである。I1差分は親PR #57へCommit `6966d11`として統合・Pushし、変更後CI Run `35308971867`（head `6966d11`）を実行中である。
- Worker outcomeは`partial`だが、実差分、AC、局所Validation、Coordinator DB Evidenceは確認済みであり、PR CI green確認とTraceability更新までI1を`IN_PROGRESS`／`NOT_ACCEPTED`に保持する。

## Coordinator Report回収・Build境界分離（2026-09-19、attempt-09）

- Runtime Rootの`worker-host/worker-1/AWOP-09-03-C0-I1/attempt-09/coordination-report.json`を確認し、`_collect AWOP-09-03-C0-I1`で`REVIEW / partial`として回収した。Worker-1はIDLEへ戻った。
- I1のroute response／dependency validationを専用moduleへ分離し、既存の認可依存validationとRead Modelの静的Production Compositionを維持したまま、従来のTurbopack `there must be a path to a root`内部panicが解消したことを確認した。Scoped／Full Lint、Typecheck、I1 Unit 6/6、直接Prisma schema validation、`git diff --check`は成功した。
- 同SnapshotのProduction Buildは、既存task-assignment／claim-reservation／conflict／queue sourceにある10件のNodeNext相対`.js` importを明示的な`Module not found`として報告した。これはI1 Write Scope外のため、正式Follow-up `AWOP-09-03-C0-I6`へ非重複Scopeで分離する。
- I1にはCancel cleanupの`title`／`actions`を専用DB Integration fixtureでassertする作業が残る。I1を`IN_PROGRESS`のままretryし、I6のBuild修正と並行して進める。I1とI6の実差分、専用`awop_test`、Control Plane PR #57 required CIを確認するまで受け入れない。

## Coordinator Report回収・DB最終確認（2026-09-19、attempt-11〜attempt-13）

- attempt-11でCancel cleanupの`title: null`／`actions: []` assertionを追加し、attempt-12／13でTask Group表示binding fixtureを受入済みI2／I4のtransaction-bound producer／repository経由へ修正した。Fail-closed Read invariant、業務状態、Schema／Migrationは変更していない。
- 対象Typecheck、Lint、compiled test build、`db:validate`、`git diff --check`は成功した。Coordinatorは生成済みPrisma Clientが対象binding modelを含むことを確認した同一Snapshot `19949bc`で、専用`awop_test` Integrationを1/1 pass、0 fail、0 skipとして実行した。接続値・Credentialは記録していない。
- I6は最初の10 import解決を`DONE`として受入済みである。I7は後続14 importを解消し、local Next.js 16.3.4 Production Build、Typecheck、Lint、Repository compile、全体testを成功させた。I1とI7はControl Plane PR #57変更後Headのrequired CI greenを確認するまで`IN_PROGRESS`／未受入とする。

## Coordinator Report回収・Composition回帰修正（2026-09-20、attempt-14〜attempt-15）

- attempt-14の変更後に親Control Plane PR #57のmandatory AWOP-02-08 DB gateが、transaction Prisma facadeをprocess-owned root clientとして扱う回帰を検出した。attempt-15ではDashboard auto-compositionをgenuine root clientだけに限定し、transaction／test facadeでは明示的なDashboard依存がない限り省略する一方、Role／Permission compositionとProduction fail-closedを維持した。
- attempt-15のReportを`REVIEW / partial`として回収した。対象Typecheck、Lint、`db:validate`、compiled Unit 7/7、`git diff --check`は成功し、変更PathはI1 Write Scope内のCompositionとUnit Testだけである。
- Coordinatorが同一最終Snapshotで専用`awop_test`を使い、mandatory AWOP-02-08 production DB gateを1/1 pass、I1専用DB Integrationを1/1 pass、いずれもfail／skipなしとして確認した。接続値・Credentialは記録していない。
- Worker成果をCommit `57f1cf1`へ固定し、先行Composition修正とともに親PR #57へ取り込んだ。PR #57の変更後Head `9b7704b`に対するrequired CI greenを確認するまでI1とI7を未受入、親C0を`IN_PROGRESS`に保持する。
