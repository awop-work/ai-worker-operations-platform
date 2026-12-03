# AWOP-09-03-C0-I2: Task Group表示名のserver-owned Read binding

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（C0／C0-I1の既存実装と重複計上しない）
- 種別：C0 Integration Follow-up
- 対応要件：[06](../../../requirements/06-task-assignment.md) 9.2、9.3、[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.2、15.1
- 対応AC：AC-03、AC-04、AC-07、AC-18
- 親チケット：AWOP-09-03-C0
- 関連親チケット：AWOP-09-03
- 依存：AWOP-06-04、AWOP-09-01（いずれも`DONE`）
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/persistence/task-group-dashboard-display.ts`（Task Groupのserver-owned表示名とProject／Task Group bindingを読む新規Read Port／projectionだけ）
- `src/control-server/task-assignment/task-group-dashboard-display-source.ts`（既存Task Groupのserver-owned作成・更新情報から表示名bindingへ渡す新規source adapterだけ。Claim／Lease／Reservation／Task状態を変更しない）
- `prisma/schema.prisma`（既存の受入済みTask Group情報で表示名を安全に保持できない場合に限る、Task Group表示bindingの最小Modelだけ。既存Task Group lifecycleの列や状態は変更しない）
- `prisma/migrations/00000000000039_awop_09_03_c0_i2_task_group_display_binding/migration.sql`（上記binding Modelを追加する場合の新規Migrationだけ）
- `tests/unit/awop-09-03-c0-i2-task-group-display-read.test.ts`
- `tests/integration/awop-09-03-c0-i2-task-group-display-read.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-03-C0-I2/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

上記以外のPath、特にAWOP-09-03-C0-I1のRoute／serializer／`project-dashboard-read-model.ts`、AWOP-09-03-C0のWeb、Task Groupの受領・状態遷移、既存Claim／Lease／Reservation、既存API、UI、Runner、Protocol、operation journal、package、共有設定、既存Test、Ticket status、README、`EXECUTION_ORDER.md`、mainは変更しない。既存のserver-owned情報で表示名を構成できる場合はSchema／Migrationを追加せず、caller input、URL、UI入力、Plan IDの推測値を表示名として採用しない。上記の新規source adapter以外のproducer接続Pathが必要な場合は実装を広げず、`partial` Reportで必要な上流Pathと理由を返す。

## 目的

AWOP-09-03のDashboard／Task Detailが、Task GroupをIDだけでなく、Projectに束縛されたserver-ownedの表示名として安全に表示できるRead境界を提供する。

## 対象

- [ ] Task Groupの表示名をserver-owned sourceからdurableに確定し、Task Group IDとProject IDへ束縛する
- [ ] 既存のAWOP-09-03-C0-I1 projectionが利用できるRead Port／payloadを提供する
- [ ] 同じTask Groupの再試行・再読込で同じbindingへ収束し、表示名をcallerやUIから注入しない
- [ ] 既存Task Groupのassignment／lifecycle規則を再実装せず、Read専用で公開する

## 対象外

- AWOP-09-03-C0-I1のHTTP Route、Project Dashboard projection、Task Detail serializerの変更
- AWOP-09-03-C0／C1／C2のWeb、Component、画面操作、Role表示の変更
- Task Groupの作成・受領・Claim・Lease・Reservation・Task状態の業務規則やTransactionの変更
- 表示名をPlan ID、Task ID、URL、caller inputから推測する互換処理
- operation／Cancel後処理のRead projection、Cancel状態機械、Remote操作、Runner／Transport handoff
- Control ServerからGitHub／Providerへの直接接続、Protocol、外部サービス、無関係なSchema／Migration、全体E2E

## 受け入れ条件

- [ ] Task Groupの表示名、Task Group ID、Project IDのbindingがserver-owned durable sourceから取得され、caller／UI入力で差し替えられない
- [ ] 同じProjectのDashboard／Task Detailへ、AWOP-09-03-C0-I1の既存Response契約に従う表示名を供給できる。新しい公開Endpointや画面側の再計算を追加しない
- [ ] Project不一致、Task Group不一致、古いVersion、欠落または不正なbindingはFail-closedとなり、他Projectの表示名を返さない
- [ ] 表示名にCredential、Token、Secret候補、絶対Path、Raw Log、Command出力を含めず、値が不明な場合に推測値や空の成功値で完了扱いにしない
- [ ] Read処理はTask Group、Task、Claim、Lease、Reservation、Queue、Auditその他の状態を変更せず、既存のassignment／lifecycle契約を保つ
- [ ] 既存Schemaで不足する場合に追加したModel／MigrationはProject／Task Group境界、再適用、Fresh DB、rollback／recoveryを満たし、無関係なModelを変更しない
- [ ] AWOP-09-03-C0-I1のretryでこのRead Portを利用できる契約と、必要な不足理由がSummary／Reportに明記される

## 検証

- [ ] Unit Test：server-owned binding、同一Project、cross-Project／cross-Task Group mismatch、stale／欠落／不正値、redaction、再読込のidempotency
- [ ] 専用`awop_test` DB Integration：Fresh Migration、表示名の作成／再読込、Project Scope、重複再適用、rollback／cleanupをskipなしで検証する
- [ ] 既存Task Group assignment／lifecycleが変わらないことを対象Testで確認する
- [ ] `npm run db:validate`、対象Typecheck、対象Lint、architecture／境界検査、`git diff --check`

## Coordinator開始ゲート（2026-09-17）

- AWOP-06-04とAWOP-09-01は`DONE`として、Task Groupのserver-owned責務とBrowser／RunnerのScope契約を確認済みである。AWOP-09-03-C0-I1は専用DB Integrationまで確認済みだが、Task Group表示名の既存Read境界不足で`IN_PROGRESS`を維持している。
- C0-I1が所有するRoute／serializer／Dashboard projectionと、C0が所有するWebを変更せず、I2はTask Group表示bindingのsource／persistence／Read Portだけを所有する。I3はoperation／Cancel後処理の新規Read adapterだけを所有し、I2とSchema／Migrationを共有しない。
- 現行Schemaに表示名の安全なdurable sourceがないことはWorker環境や`local-test-db`の実行事故ではない。必要な最小bindingだけをこのTicketの正式Scopeに含め、推測値で受入しない。
- `none`／`control-plane`でDispatchし、専用DB IntegrationはCoordinatorが同一Snapshotで再確認する。Host／Transportの`UNAVAILABLE`表示だけでTicketを`BLOCKED`へ変更しない。

## 実装メモ

表示名はUIのlabelやcallerが決める値ではなく、ProjectとTask Groupへserver側で束縛された永続情報から投影する。既存のTask Group sourceへ接続できない場合はTask Groupの業務状態を新設せず、必要なproducer PathをReportへ返してCoordinatorの再分解を受ける。I2の受入後にC0-I1を再確認し、C0のLive API受入へ進む。

## Coordinator Host Retry（2026-09-17）

- attempt-01はWorker-2 HostがTicket開始前の`_begin`で失敗し、Report／製品差分を生成しなかった。`_collect AWOP-09-03-C0-I2`はReport未生成として回収対象外になった。
- この実行エラーをRuntime assignment stateへ`exec_error`として記録し、Ticketの正式状態は`IN_PROGRESS`のままWorker-2を解放した。`_block`や`DONE`への変更は行っていない。
- 同じTicketを`none`／`control-plane`でWorker-2のattempt-02へ再Dispatchした。attempt-02の実差分とEvidenceを確認するまでI1 retry、C0受入、C1／C2 Dispatchは行わない。

## Coordinator Report回収（2026-09-17、attempt-02）

- Runtime RootのReportと生成Summaryを確認し、Task Group表示名のserver-owned provenance、Project／Task Group binding、durable persistence、Read／Task projection、fail-closed検査、専用Unit／Integration Testの6 Pathを回収した。Write Scope検査のためMigration pathを正式Ticketへ明示した後、`_collect AWOP-09-03-C0-I2`を実行し、attempt-02を`REVIEW / partial`として回収した。
- Typecheck 2系統、compiled Test、対象Lint、Unit 7件、`npm run db:validate`、Architecture、`git diff --check`は成功した。専用`awop_test` Integrationは`TEST_DATABASE_URL`未設定でskip、`npm run db:generate`はlocal `node_modules`の権限エラーで未完了だった。
- 既存Task Groupのcreate／update producerにdisplayName sourceがなく、Write Scope外のlifecycle producer接続は行われていない。producerのdurable接続と専用DB Integrationが未確認のため、I2は`IN_PROGRESS`を維持する。`_accept`および`_block`は行わず、C0-I1 retryへ進まない。

## Coordinator retry Dispatch（2026-09-17、attempt-03）

- AWOP-06-04とAWOP-09-01の依存、Task Group表示bindingの固定契約、Migrationを含む非重複Write Scopeを再確認した。`db:generate`の権限エラーは実装継続を止める業務Blockerではないため、同じI2 Ticketを`none`／`control-plane`でWorker-1のattempt-03へ再Dispatchした。
- attempt-01／02の成果を保持し、source adapterの既存producer接続をWrite Scope内で可能か確認する。producer所有Pathが必要な場合は越境実装せず、正式な不足Pathと依存をReportへ返す。専用DB IntegrationはCoordinatorが同一Snapshotで確認する。
- attempt-03の差分、producer接続可否、専用DB Evidenceを確認するまでI2を`DONE`へせず、C0-I1 retry、C0受入、C1／C2 Dispatchへ進まない。

## Coordinator Report回収（2026-09-17、attempt-03）

- Runtime RootのReportと生成Summaryを確認し、既存6 PathのProject-scoped durable binding、fail-closed read、idempotent rebind、redaction検査とFocused Testを回収した。`_collect AWOP-09-03-C0-I2`の結果は`REVIEW / partial`である。
- `npm run db:validate`、Typecheck 2系統、compiled Test、対象Lint、Unit 7件、`git diff --check`は成功した。専用`awop_test` IntegrationはDB未設定でskipし、`npm run db:generate`とarchitecture checkはlocal `node_modules`権限エラーのため未完了だった。
- 既存Task Group lifecycleにはserver-owned display-nameを供給するin-scope producerがなく、source adapter／Read Portを本番へ接続するにはWrite Scope外のlifecycle／composition変更が必要である。producer経路と専用DB／Prisma生成Evidenceが未確認のため、I2は`IN_PROGRESS`を維持し、`_accept`／`_block`は行わない。C0-I1 retry、C0受入、C1／C2 Dispatchも保留する。

## Coordinator専用DB連携Retry（2026-09-18、attempt-04）

- I4の既存Association／Producer Integrationを同一Snapshotで再検証した結果、I2のRead Portが実DBの`readForTask`経路で失敗した。I2所有の`task-group-dashboard-display.ts`にある`withTransaction`が、Prisma Clientの`$transaction`を所有Clientへbindせず呼び出していることを、製品コードを変更しない直接診断で特定した。I4はI2のPathを変更せず、I2で修正する。
- I2を`IN_PROGRESS`のまま維持し、attempt-04のWrite Scopeを既存`task-group-dashboard-display.ts`のTransaction invocation修正と、そのRead／binding Unit／Integration regression Testだけに限定する。Task Group lifecycle、producer接続、Schema／Migration、I3、R2は変更しない。
- attempt-04のReport、実差分、専用`awop_test`でのI2／I4再検証、`db:validate`、Typecheck、Lint、architecture／boundary、`git diff --check`を確認するまで、I2を`DONE`へせず、I4の受入、C0-I1 retry、C0受入、C1／C2 Dispatchへ進まない。

## Coordinator実Dispatch記録（2026-09-18、attempt-04）

- I2の既存Read／persistence Write ScopeとI4のProducer／Integration Test Scopeが非重複であることを確認し、`none`／`control-plane`でWorker-2へattempt-04をDispatchする。I2は`IN_PROGRESS`を維持する。

## Coordinator Report回収（2026-09-18、attempt-04）

- Runtime Rootの`worker-host/worker-1/AWOP-09-03-C0-I2/attempt-04/coordination-report.json`と生成Summaryを確認し、I2所有のRead repositoryでPrisma `$transaction`を所有Clientへbindする修正と、Transaction context regression coverageの3 Pathを回収した。`_collect AWOP-09-03-C0-I2`の結果は`REVIEW / partial`で、Worker-1はIDLEへ戻った。
- Control Plane／Control Plane Test Typecheck、`db:validate`、compiled I2 Unit 7/7、compiled I4 Unit 4/4、対象Architecture、`git diff --check`は成功した。Worker環境の専用DB Integration 2件はskipで、`db:generate`はmanaged filesystemのEPERMだった。

## Coordinator専用DB再検証（2026-09-18、attempt-04現行Snapshot）

- `.env`の参照値を実行時に展開し、Guard済みloopback `awop_test`でI2 Source Integrationをskipなし実行した。opt-in確認とTransactionを用いたbinding永続化・再読込までは通過した。
- 2 tests中1 pass／1 failとなった。cross-project拒否のAssertionが、server-owned adapterから発行されていないplain `source`を渡して`TASK_GROUP_DASHBOARD_DISPLAY_INPUT_INVALID`（source）となる現行fail-closed結果に対し、`PROJECT_SCOPE_DENIED`を期待していた。これはI2 Integration Fixture／Assertionの不整合であり、Transaction修正、Schema／Migration、Read本体の失敗ではない。
- I2を`IN_PROGRESS`のまま保持し、`_accept`／`_block`は行わない。cross-project Assertionだけを発行済み`serverOwnedSource`へ合わせ、同じ専用DB Gateを再実行する。I4のProducer、I3、R2、Task Group lifecycleは変更しない。

## Coordinator retry Dispatch（2026-09-18、attempt-05）

- I2の既存Read／persistence差分を保持し、専用Integrationのcross-project Assertionだけを現行server-owned source契約へ適合させるRetryとして、`none`／`control-plane`でWorker-2へattempt-05をDispatchする。I2は`IN_PROGRESS`を維持する。
- attempt-05のReport、実差分、専用`awop_test`のI2 Gateを確認するまでI2を`DONE`へせず、I4の再検証とI5の同一Path競合解消は保留する。

## Coordinator Report回収（2026-09-18、attempt-05）

- Runtime Rootの`worker-host/worker-1/AWOP-09-03-C0-I2/attempt-05/coordination-report.json`を確認し、cross-Project Integration Assertionを発行済みserver-owned sourceへ適合させたTest変更を回収した。`_collect AWOP-09-03-C0-I2`の結果は`REVIEW / partial`で、Worker-1はIDLEへ戻った。
- 変更Pathは`tests/integration/awop-09-03-c0-i2-task-group-display-read.test.ts`のみで、I2のWrite Scope内にある。Control Plane／Control Plane Test Typecheck、compiled Test、I2 Unit 7/7、対象Lint、`npm run db:validate`、Architecture、`git diff --check`は成功した。Worker環境の専用DB Integrationはskipであり、skipを成功Evidenceには扱わない。
- Worker Reportのpartialを理由に`_accept`／`_block`は行わず、Coordinatorが同一最終Snapshotで専用`awop_test` Integrationをskipなし再実行して、Project Scope拒否とTransactionを用いた永続化・再読込・cleanupを確認する。I2は`IN_PROGRESS`を維持する。

## Coordinator専用DB再検証（2026-09-18、attempt-05現行Snapshot）

- `.env`の参照値を実行時に展開し、接続先を出力せず、`TEST_DATABASE_URL`がloopbackの専用`awop_test`で`DATABASE_URL`と異なることをGuard確認した。I2 Source Integrationを`RUN_DATABASE_INTEGRATION=1`でskipなし実行した。
- 2 tests中2 pass／0 fail／0 skippedとなった。専用PostgreSQL上でopt-in確認、Prisma Transactionを用いたProject-scoped bindingの永続化・再読込、発行済みserver-owned sourceによるcross-Project拒否を確認した。
- I2の専用DB Gateは通過した。受入対象Path、Reportの局所Validation、TicketのACとDB Evidenceを同一Snapshotで突合し、required CI／最終受入条件が未確認の間はI2を`IN_PROGRESS`のまま保持する。`_accept`／`_block`は未実行で、I4の再検証およびI5の同一Path競合解消を継続する。

## Coordinator最終完了Report取得Dispatch（2026-09-18、attempt-06）

- Coordinator側でattempt-05現行Snapshotの専用`awop_test` Integration、実差分、AC、局所Validationを確認したが、Runtimeの`_accept`は`REVIEW`かつWorker outcome=`completed`だけを受理する。attempt-05は専用DBをWorker環境でskipしたため`partial`であり、これは業務Blockerではない。
- I2を`IN_PROGRESS`のまま、既存3 Pathと専用DB成功Evidenceを保持し、同じTicketの最終完了Reportだけを`none`／`control-plane`でIDLE WorkerへDispatchする。I2のWrite Scope外、I4／I5／I3／R2、Schema／Migration、lifecycle producerは変更しない。
- attempt-06のReportと既存Coordinator DB Evidenceを突合してから`_accept`を再試行する。`_block`は行わず、I4の再検証とI5の同一Path競合解消は継続する。

## Coordinator Report回収（2026-09-18、attempt-06）

- Runtime Rootの`worker-host/worker-1/AWOP-09-03-C0-I2/attempt-06/coordination-report.json`を確認し、既存I2実装を変更せずに完了条件を再確認したReportを回収した。`_collect AWOP-09-03-C0-I2`の結果は`REVIEW / completed`で、Worker-1はIDLEへ戻った。
- 追加変更Pathはなく、現行SnapshotのI2対象PathはRead repository、server-owned source adapter、必要なSchema／Migration、I2 Unit／Integration Testに限定されている。`npm run db:validate`、Control Plane／Control Plane Test Typecheck、compiled Test、I2 Unit 7/7、対象Lint、Architecture、file-size check（既存warning 1件・failure 0件）、`git diff --check`は成功した。wrapperのPrisma生成は既知のmanaged filesystem EPERMで到達不能だが、対応するcompiled checkは成功している。
- Coordinatorの専用`awop_test`最終Snapshot Evidence（2/2 pass、0 skip）と、I2のserver-owned／Project境界／idempotent read／Read-only lifecycle ACを突合した。未解決のFollow-upはなく、`_block`は行わない。

## Coordinator受入（2026-09-18、attempt-06）

- I2の実差分、Write Scope、AC、Unit／専用DB Integration、否定系のFail-closed Evidence、局所Validationを確認し、I2を受入可能と判断した。I2は既存Task Group lifecycleやI4／I5／I3／R2のScopeを変更していない。
- `AWOP_AGENT_ID=coordinator npm run agents -- _accept AWOP-09-03-C0-I2`を実行し、Runtime上の受入結果を確認する。C0-I1 retryは、I4／I5の依存と合わせて別途判定する。

## Coordinator親PR required CI再確認（2026-09-18、PR #57 run 35302425127）

- 親Control Plane PR #57の正規CIはArchitecture／file-size／Lint／Typecheck／Buildまで成功したが、compiled Prisma baselineで1件failした。I2の`00000000000039_awop_09_03_c0_i2_task_group_display_binding/migration.sql`が、Prisma schema由来の`task_group_dashboard_display_bindings_project_id_source_ver_idx`および`task_group_dashboard_display_bindings_project_id_task_group_key`を含まないため、forward migrationがcurrent schemaを追跡できていない。
- この実差分により、I2の前回受入記録を完了扱いにせず、状態を`IN_PROGRESS`へ戻す。同一TicketのretryでMigration／Prisma schema整合だけを修正し、PR #57の同一Head CIを再実行する。I3／I4の受入成果、I5、C0-I1、Web、R2、親ACのScopeは変更しない。

## Coordinator retry Dispatch（2026-09-18、attempt-07）

- PR #57のPrisma baseline failureをI2のMigration／schema整合に限定して修正するため、`none`／`control-plane`でWorker-2へattempt-07をDispatchした。I2のRead／source／producer実装、I3／I4／I5、C0-I1、R2、Web、Runner／TransportのScopeは変更しない。
- attempt-07のReport、親PR #57の同一Head CI、専用`awop_test`、`git diff --check`を再確認するまでI2を受入せず、C0-I1 retryと09-03親の完了判定を保留する。

## Coordinator受入（2026-09-18、attempt-07）

- attempt-07の`completed` Reportと実差分を確認し、変更は`00000000000039_awop_09_03_c0_i2_task_group_display_binding/migration.sql`のPrisma生成名との不一致を修正する2行だけで、I2 Write Scope外の差分は取り込まなかった。`db:validate`、Control Plane Test compile、I2 Unit 7/7、Prisma baseline比較、`git diff --check`は成功した。`db:generate`のEPERMはmanaged filesystemの実行環境結果であり、I2業務Blockerとは扱わない。
- Coordinatorの既存専用loopback `awop_test` Evidence 2/2 pass（skipなし）と、Task Group表示bindingのProject／Task Group境界・Read-only・cross-Project拒否を同一最終Snapshotで確認した。
- 親PR #57へMigration修正Commit `b122526`を統合し、Control Plane CI run `35303571519`（head `b122526`）で通常check、Migration／schema ownership、typecheck、lint、build、既存必須DB Integrationをすべて成功確認した。
- 実差分、AC、専用DB Evidence、CI Gateを突合して`AWOP-09-03-C0-I2`を`DONE`として受入した。I2／I3／I4の固定Read／producer境界を前提に、I5最終受入後はC0-I1 retryを開始可能とする。親`AWOP-09-03`はC0-I1、C0、C1、C2と親ACの受入まで`IN_PROGRESS`を維持する。
