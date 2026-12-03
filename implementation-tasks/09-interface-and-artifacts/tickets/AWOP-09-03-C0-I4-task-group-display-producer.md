# AWOP-09-03-C0-I4: Task Group表示bindingのProduction producer接続

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（C0／C0-I1〜I3の工数へ二重計上しない）
- 種別：C0 Integration Follow-up
- 対応要件：`requirements/04-workflow.md` 7.3、`requirements/06-task-assignment.md` 9.2〜9.3、`requirements/09-interface-and-artifacts.md` 14.1、15.1、16.1
- 対応AC：AC-03、AC-04、AC-07
- 親チケット：AWOP-09-03-C0
- 関連親チケット：AWOP-09-03
- 依存：AWOP-04-03、AWOP-04-04-D1、AWOP-06-04、AWOP-09-01（すべて`DONE`）、AWOP-09-03-C0-I2の既存source／binding契約（固定済み。I2全体の受入完了は待たない）
- 所有Repository：`awop-control-plane`

## 目的

SupervisorがTask GroupとTaskを作成または既存のTask GroupへTaskを関連付けるProduction経路で、server-ownedのTask Group表示bindingを同じ永続処理へ接続する。

I2が定義したProject／Task Group bindingを、Dashboardが参照する実データへ到達させる。

## Write Scope

- `src/control-server/persistence/task-plan-repository.ts`（Supervisorの承認済みTask PlanからTask Group／Taskの作成または関連付けを行う既存Transactionへのproducer接続だけ）
- `src/control-server/request/supervisor/supervisor-proposal-validation.ts`（Task Groupの表示情報を含む場合のserver-owned入力検証と、未検証値を通さない最小変更だけ）
- `src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-production-composition.ts`（既存のProduction Task Plan／Task handoffへTask Group producerを渡す最小Compositionだけ）
- `src/control-server/workflow/explore-result-acceptance/explore-result-acceptance.ts`（承認済みExploreからImplementation Taskを作る経路で、既存Task Group bindingを保つ関連付けが必要な場合の最小変更だけ）
- `src/control-server/task-assignment/task-group-dashboard-display-producer.ts`（I2のRead／persistence契約を利用して、server-owned Task Group作成情報をdurable bindingへ渡すproducer。新規状態機械は持たない）
- `tests/unit/awop-09-03-c0-i4-task-group-display-producer.test.ts`
- `tests/integration/awop-09-03-c0-i4-task-group-display-producer.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-03-C0-I4/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

I2が所有する`task-group-dashboard-display-source.ts`、`task-group-dashboard-display.ts`、既存のSchema／Migrationは参照専用とする。

I2の既存契約がProduction producerから利用できない場合は、I2のPathを変更せず、必要な公開境界と理由を`partial` Reportの`followup_requests`へ返す。

上記以外のPath、特にTask GroupのClaim／Lease／Reservation／Assignee／状態遷移、Dashboard Route／serializer、AWOP-09-03-C0-I1、C0のWeb、I3のOperation／Cancel Read adapter、Runner、Transport、Protocol、GitHub／Provider接続、既存Schema／Migration、共有設定、Ticket status、README、`EXECUTION_ORDER.md`、mainは変更しない。

## 対象

- [ ] Serverが検証済みSupervisorのTask Group作成境界を通して、Project ID、Task Group ID、Task Plan／Contract Version、表示情報を確定する
- [ ] Task Group row、子Taskの関連付け、I2のdurable display bindingを同じPrisma Transactionへ接続し、commit前のbindingを公開しない
- [ ] accepted Task PlanとExplore受理後のImplementation Task経路が、server-ownedのTask Group identityを保持する。欠落した関連付けは推測せず拒否する
- [ ] Browser、UI、公開caller、URL、Plan ID、Task IDから表示名やTask Group対象を補わず、未検証の表示情報を永続化しない
- [ ] 既存のTask Group assignment／lifecycle／Reservation規則を再実装せず、producerを既存Portへ接続する

## 対象外

- Task Group表示bindingのRead Port、Schema／Migration、Dashboard projection自体の変更
- Task Groupの業務状態、子TaskごとのAssignee、Claim、Lease、Reservation、Queue、Cancelの変更
- Browser API、UI、公開入力の拡張、URLからのidentity推測、Task／Plan IDを表示名にするfallback
- Control ServerからGitHub／Providerへの直接接続、Remote操作、Runner／Transportの実装
- 既存I2／I3のTicket status、親Ticketの受入、親PRの作成またはMerge

## 受け入れ条件

- [ ] ProductionのSupervisor Task Plan経路が、検証済みのserver-owned Task Group creation／associationからI2のdurable binding producerを呼び出し、Dashboard Readが同じProject／Task Groupの表示情報を再読できる
- [ ] Task Group row、子Task association、display bindingのいずれかが失敗した場合、同じTransactionをrollbackし、半端なGroup／Task／bindingを成功扱いにしない
- [ ] 同一Proposalのretry、重複Task Plan、重複Task Group、crash後の再開が一つのserver-owned bindingへ収束し、既存のTask／Groupを二重作成しない
- [ ] Project不一致、Task Group不一致、Task Plan／Contract Version不一致、欠落したserver-owned source、古い入力、cross-task mismatchをfail-closedで拒否する
- [ ] 表示名とbindingにCredential、Token、Secret候補、絶対Path、Raw Log、Command出力を保存せず、値が不明な場合に推測値で成功を返さない
- [ ] accepted ExploreからのImplementation Task作成が既存Task Groupへ関連付く場合、source Task／Snapshotのserver-owned identityを保持し、caller指定で別Project／別Groupへ差し替えられない
- [ ] Task Group自体にAssigneeを設定せず、既存の子Taskごとのassignment／lifecycle／Reservation不変条件を維持する
- [ ] I2のRead／persistence契約を変更せず、I2受入後のC0-I1 retryへ実データを供給できる
- [ ] Control ServerはGitHub／Providerへ直接接続せず、対象経路に新しいRemote／Runner／Transport実装を追加しない

## 検証

- [ ] Unit Test：server-owned producer、同一Projectの作成／関連付け、duplicate／retry／stale／欠落、cross-project／cross-task mismatch、redaction、Task Group Assignee不変性
- [ ] 専用`awop_test` DB Integration：Fresh Migration上のSupervisor Production経路、Task Group／Task／binding同一Transaction、rollback／crash recovery、重複再送、out-of-order通知、Read-only lifecycle不変性をskipなしで確認する
- [ ] accepted ExploreからImplementation Taskを作る経路のserver-owned Group identity保持と、別Project／別Group差し替え拒否を専用DBで確認する
- [ ] `npm run db:validate`、対象Typecheck、対象Lint、architecture／boundary検査、`git diff --check`
- [ ] 変更後のControl Plane CI gateで対象Test、Typecheck、Lint、Buildが成功することを同一Snapshotで確認する
- [ ] `implementation-tasks/13-decisions/TRACEABILITY.md`にproducer、binding、検証Evidenceの対応を記録する

## Coordinator開始ゲート（2026-09-17）

- AWOP-04-03、AWOP-04-04-D1、AWOP-06-04、AWOP-09-01の依存は`DONE`で、Supervisorのtyped proposal、accepted Explore、Task Groupの子Task担当境界、内部API／Project Scope契約を確認済みである
- AWOP-09-03-C0-I2はserver-owned bindingのsource／persistence／Read契約を実装中だが、その契約と既存差分は固定されている。I4はI2のPathを変更せず、I2の全受入完了を依存条件にしない
- I2のSchema／MigrationとI4のProduction producer、I3のOperation／Cancel Read adapterはWrite Scopeが分かれている。同時Dispatchしても共有Schema／Migrationを変更しない
- I4の実装で既存Supervisor入口にdisplay sourceが存在しない場合、UI／caller／ID推測を追加せず、欠落するproducer入力と必要PathをReportへ返す。別Ticketが必要な状態をI4の`DONE`根拠にしない
- `none`／`control-plane`でDispatchし、専用`awop_test` DB IntegrationはCoordinatorが同一Snapshotで再確認する。Worker Host、Transport、`db:generate`の実行エラーは業務Blockerとして扱わない

## 実装メモ

Task Group表示情報の信頼元は、Supervisorが作成判断を返した後にControl ServerがProject／Task Plan／Contract Versionと照合して受理した作成Contextとする。

Browserや外部callerの表示値を、そのままTask Groupの権威ある情報として保存しない。

I2のbinding Portを同じPrisma Transactionから呼び出し、commit後の再読でProject／Task Group／Taskのidentityが一致することを確認する。

Task Groupの作成境界が現在のProduction経路に存在しない場合は、Task Group lifecycleを新設して範囲を広げず、Coordinatorへ不足する入口を返す。

## Coordinator Dispatch記録（2026-09-17、attempt-01）

- 依存するAWOP-04-03、AWOP-04-04-D1、AWOP-06-04、AWOP-09-01を`DONE`として確認し、I2の既存source／binding契約、I3のRead Scope、親C0のWeb／I1のRoute Scopeとの非重複を確認した。I4を`READY`から`IN_PROGRESS`へ変更し、Worker-1へ`none`／`control-plane`でDispatchした。
- I2のRead／persistence Pathを変更せず、Supervisor／Task Plan Production経路へproducerを接続する。display sourceが存在しない場合もcaller入力やID推測を追加せず、必要な不足PathをReportへ返す。
- 専用`awop_test` DB Integration、変更差分、受入条件、Typecheck／Lint／CI gateを確認するまでI4を`DONE`へせず、C0-I1 retryとC0受入へ進まない。

## Coordinator Report回収（2026-09-17、attempt-01）

- Runtime Rootの`worker-host/worker-1/AWOP-09-03-C0-I4/attempt-01/coordination-report.json`と生成Summaryを確認し、Task Group display producer、Supervisor validation、Task Planの既存Group関連付け、Explore後続TaskのGroup identity保持を回収した。`_collect AWOP-09-03-C0-I4`の結果は`REVIEW / partial`で、Worker-1は`IDLE`へ戻った。
- Web／Repository／Control PlaneのTypeScript、Control Plane TestのTypeScript、Lint、compiled Test、Unit 3件、既存回帰Test、`db:validate`、Architecture、差分検査は成功した。専用`awop_test` Integration 2件はWorker環境でskip、`npm run check:architecture`は共有Prisma生成物のEPERMで未完了だった。
- Workerは既存のTask Group creation／display-source factoryが不足しているため、既存association pathまでを接続し、推測のlifecycleを追加していない。Production factory接続、専用DBのrollback／retry／crash／duplicate／cross-project検証、full CI gateが未確認であるため、I4を`IN_PROGRESS`のまま保持する。`_accept`／`_block`は行わず、必要な不足入口を同一I4のretryまたは正式Follow-upで判定する。

## Coordinator専用DB再検証（2026-09-18、attempt-03現行Snapshot）

- attempt-03のFixture修正を含む現行Runtime Snapshotを、`${AWOP_POSTGRES_USER}`等の`.env`参照を実行時に展開したGuard済みloopback `awop_test`へ接続し、I4 Integrationをskipなしで実行した。接続・Schema・Migration・Fixture digestは通過し、opt-in確認は1 passとなった。
- 2 tests中1 pass／1 failとなった。既存Task associationとdisplay bindingの作成・再送後、`readForTask`のDB Readで`TASK_GROUP_DASHBOARD_DISPLAY_STORE_UNAVAILABLE`が発生した。製品コードを変更せずに行った同一Schemaの直接診断では、`withTransaction`が`client.$transaction`を未bindの関数として呼び出すとPrismaの`_engineConfig` TypeErrorになることを再現した。
- 失敗PathはI2所有の`task-group-dashboard-display.ts`内のTransaction invocationであり、I4のReference-only境界を越えて修正しない。I4は`IN_PROGRESS`を維持し、`_accept`／`_block`は行わない。I2でTransaction bindingを修正し、I4の既存Association／Producer Integrationを同じ専用DB Gateで再実行する。

## Coordinator Report回収（2026-09-18、attempt-03）

- Runtime Rootの`worker-host/worker-1/AWOP-09-03-C0-I4/attempt-03/coordination-report.json`と生成Summaryを確認し、既存Producer実装を保持したまま、専用Integration FixtureのContract／Repository scope digestをProduction algorithmから導出する1 Pathの修正を回収した。`_collect AWOP-09-03-C0-I4`の結果は`REVIEW / partial`で、Worker-1はIDLEへ戻った。
- Focused Unit 4/4、Integration Fixture TypeScript check、対象ESLint、`db:validate`、`git diff --check`、`npx tsc -p tsconfig.json --noEmit`は成功した。専用`awop_test` IntegrationはWorker環境のPostgreSQL未到達で未完了であり、CoordinatorのskipなしDB Gateとrequired CI gateも未確認である。
- I4は`IN_PROGRESS`のまま保持し、`_accept`／`_block`は行わない。Coordinatorが同一Snapshotで既存Associationのrollback／retry収束を含む専用DB Integrationを再実行し、実差分・受入条件・required CI gateを確認するまで、I5の同一Path競合を解消したDispatchへ進まない。

## Coordinator専用DB再検証（2026-09-18、attempt-02現行Snapshot）

- Worker-3のpartial成果を回収後、Guard済みloopback `awop_test`でI4 Integrationをskipなし実行した。opt-in／専用DB確認の1件は成功し、既存Group associationの2件目は実Transactionへ到達した。
- 2 tests中1 pass／1 failとなった。`createTask`のapproved Contract Version再読込で`TASK_PLAN_REPOSITORY_INVARIANT_VIOLATION`が発生し、Fixtureの`contract_versions.content_digest`と`contract_repositories.scope_digest`が実Contractから計算したdigestではなくplaceholderだったため、既存永続契約が正しく拒否した。DB到達性、Migration適用、I4 producer本体の失敗ではない。
- I4を`IN_PROGRESS`のまま保持し、`_accept`／`_block`は行わない。Fixtureのdigestを既存Contract計算結果へ合わせ、同じ専用DB Gateを再実行する。新規Group creationとI5のScopeは変更しない。

## Coordinator専用DB再検証（2026-09-18、I2 attempt-05反映後のI4現行Snapshot）

- I2 attempt-05のcross-Project Fixture修正とI2所有Transaction binding修正を含む現行Runtime Snapshotを、Guard済みloopback専用`awop_test`へ接続し、I4 Integrationを`RUN_DATABASE_INTEGRATION=1`でskipなし実行した。
- 2 tests中2 pass／0 fail／0 skippedとなった。opt-in確認に加え、既存Task associationとdisplay bindingを同一Transactionで作成し、失敗／再送後にrollbackとretry収束を確認した。
- I4の専用DB Gateは通過した。ただしWorker Reportはpartialで、I4のProduction composition／新規Group creationはI5のScope、required CI gateとTRACEABILITY更新は未確認である。I4を`DONE`へ繰り上げず、`_accept`／`_block`は未実行のままI5のScope競合解消と最終受入を継続する。

## Coordinator最終完了Report取得Dispatch（2026-09-18、attempt-04）

- Coordinator側でI2修正後のI4現行Snapshotについて専用`awop_test` Integration、既存Associationのrollback／retry、実差分、I4のACを確認したが、attempt-03のWorker outcomeは`partial`だった。Runtimeの`_accept`は`REVIEW`かつWorker outcome=`completed`だけを受理するため、I4を`IN_PROGRESS`のまま最終完了Reportだけを取得する。
- I4の既存Producer／Association Pathと専用Integration TestのScopeを保持し、I5が所有する新規Task Group creation、I2／I3／R2、共有Schema／Migration、既存Task lifecycleの外部変更は行わない。Worker-3へ`none`／`control-plane`でattempt-04をDispatchする。
- attempt-04のReport、I4の専用DB成功Evidence、AC、局所Validationを突合してから`_accept`を再試行する。I5の同一Path競合と、I4の未確認Production composition／TRACEABILITYは完了扱いにしない。`_block`は行わない。

## Coordinator Report回収（2026-09-18、attempt-04）

- Runtime Rootの`worker-host/worker-3/AWOP-09-03-C0-I4/attempt-04/coordination-report.json`を確認し、既存I4実装を変更せず最終Snapshotを再確認したReportを回収した。`_collect AWOP-09-03-C0-I4`の結果は`REVIEW / completed`で、Worker-3はIDLEへ戻った。
- 追加変更Pathはなく、現行I4のProducer／Association実装と専用Unit／Integration TestはI4 Write Scope内にある。Control Plane Test／Repository remaining Typecheck、compiled Test、対象Lint、`db:validate`、compiled focused／related Unit 37/37、`git diff --check`は成功した。file-size checkは既知のPrisma generated-client EPERMで未完了だが、製品Blockerではない。
- CoordinatorがI2修正後の同一SnapshotでI4専用`awop_test` Integrationをskipなし実行し、2/2 passを確認済みである。既存Task associationとdisplay bindingの同一Transaction作成、rollback／retry収束、lifecycle不変性のEvidenceをACと突合した。
- 新規Task Group creation／Production compositionはI5の正式ScopeでありI4へ取り込まない。TRACEABILITY更新とrequired CI gateの最終確認も未完了のため、I4は`IN_PROGRESS`を維持し、`_accept`／`_block`はまだ行わない。I5の同一Path競合解消後にI4とI5の受入を分けて判定する。

## Coordinator Scope-limited受入（2026-09-18、attempt-04）

- I4の受入範囲を、I4が所有する既存Task Group association、I2 display binding producer、Supervisor／Exploreからのserver-owned Group identity保持へ限定して確認した。Coordinatorの専用`awop_test` 2/2 pass、Unit 37/37、Typecheck／Lint／Architecture／`db:validate`／`git diff --check`と、I4 Reportの完了結果を突合した。
- 新規Task Group rowの作成ContextとProduction compositionは、I4のScope外として正式I5へ分離済みである。I4を受入しても親AWOP-09-03-C0のACやI5の完了を意味せず、I5の同一Transaction／新規creation Evidenceを別途必須とする。
- 全体CI wrapperのPrisma実行環境エラーはI4固有の失敗ではなく、対象compiled gateは成功しているため、全体回帰は親PRの最終CIへ委譲する。TRACEABILITYはI2／I3受入とI4既存association Evidenceを反映し、I5 pendingを明記する。
- I4の実差分、Scope、AC対応Evidence、専用DB、局所Validationに未解決のI4固有事項はないため、`AWOP_AGENT_ID=coordinator npm run agents -- _accept AWOP-09-03-C0-I4`を実行する。`_block`は行わない。

## Coordinator retry Dispatch（2026-09-18、attempt-03）

- attempt-02の実DB結果に基づき、I4の既存Association／producer実装を保持し、Integration FixtureのContract／Repository digestだけを既存永続契約へ適合させるRetryとして、Worker-3へ`none`／`control-plane`でattempt-03をDispatchする。I5が所有する新規Group creation、I3、R2の差分は取り込まない。
- attempt-03のReportと差分を確認後、CoordinatorがGuard済み`awop_test`でI4 Integrationをskipなし再実行し、rollback／retry／duplicate／cross-project境界とrequired gateを確認する。
- attempt-03およびCoordinator再検証が完了するまでI4を`DONE`へせず、I5の同一Path競合を解消した後にのみI5をDispatchする。

## Coordinator実Dispatch記録（2026-09-18、attempt-03）

- Retry計画どおり`AWOP_AGENT_ID=coordinator npm run agents -- _dispatch ... none control-plane`を実行し、I4をWorker-3のattempt-03へ割り当てた。I4は`IN_PROGRESS`を維持する。

## Coordinator実Dispatch記録（2026-09-17、attempt-02）

- Retry計画どおり`AWOP_AGENT_ID=coordinator npm run agents -- _dispatch ... none control-plane`を実行し、I4をWorker-3のattempt-02へ割り当てた。I4は`IN_PROGRESS`を維持し、I5は`task-plan-repository.ts`のWrite Scope競合を避けて`READY`で待機する。

## Coordinator retry Dispatch（2026-09-17、attempt-02）

- I4のpartial成果を確認し、新規Task Group rowの作成・作成Contextからのdisplay source確定・Production factory接続はI5へ分離した。I4のRetryは既存Task Group association、I2 durable binding producer、Supervisor／Exploreの既存Group identity保持だけを対象とし、I5が所有する`persistPlan`の新規creation blockを変更しない。
- I4とI3、R2のWrite Scopeが非重複で、依存するI2の固定契約とAWOP-04／06／09の基底Ticketも確認済みである。Worker-3が`IDLE`のため、I4を`IN_PROGRESS`のまま`none`／`control-plane`でattempt-02へ再Dispatchする。
- attempt-02の実差分、既存Association経路の専用`awop_test` Integration、rollback／duplicate／cross-project境界、局所Validationとrequired CI gateを確認するまでI4を`DONE`へせず、I5は同じPathの競合を避けて待機させる。

## Coordinator Scope Boundary（2026-09-17）

- attempt-01の実差分は、既存Task Group rowへの子Task associationとI2 producer portの接続までを対象とする。新規Task Group rowを作成するProduction入口は現行実装に存在しないため、I4の完了条件へ含めて未確認のまま繰り上げない。
- 新規Group作成、作成Contextからのserver-owned display source確定、Production composition root接続は、[AWOP-09-03-C0-I5](./AWOP-09-03-C0-I5-task-group-production-creation.md)の専用Scopeとする。I4のretryはI5が所有する`persistPlan`のcreation blockを変更せず、既存association／binding helperだけを扱う。
- I5はI4の固定producer契約を利用するが、I4の未確認DB／CI Evidenceを受入済みとみなさない。I2、I3、I4、I5の実差分とEvidenceを統合してからC0-I1再確認へ進む。

## Coordinator Report回収（2026-09-17、attempt-01）

- Runtime Rootの`worker-host/worker-1/AWOP-09-03-C0-I4/attempt-01/coordination-report.json`と生成Summaryを確認し、Task Group display producer、Supervisor validation、Task Planの既存Group関連付け、Explore後続TaskのGroup identity保持を回収した。`_collect AWOP-09-03-C0-I4`の結果は`REVIEW / partial`で、Worker-1は`IDLE`へ戻った。
- Web／Repository／Control PlaneのTypeScript、Control Plane TestのTypeScript、Lint、compiled Test、Unit 3件、既存回帰Test、`db:validate`、Architecture、差分検査は成功した。専用`awop_test` Integration 2件はWorker環境でskip、`npm run check:architecture`は共有Prisma生成物のEPERMで未完了だった。
- Workerは既存のTask Group creation／display-source factoryが不足しているため、既存association pathまでを接続し、推測のlifecycleを追加していない。Production factory接続、専用DBのrollback／retry／crash／duplicate／cross-project検証、full CI gateが未確認であるため、I4を`IN_PROGRESS`のまま保持する。`_accept`／`_block`は行わず、必要な不足入口を同一I4のretryまたは正式Follow-upで判定する。
