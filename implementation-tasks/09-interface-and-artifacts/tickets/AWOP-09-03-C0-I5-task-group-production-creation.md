# AWOP-09-03-C0-I5: Task Group作成とdisplay sourceのProduction境界

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（C0／C0-I2／C0-I4の工数へ二重計上しない）
- 種別：C0 Integration Follow-up
- 対応要件：[04](../../../requirements/04-workflow.md) 7.3、[06](../../../requirements/06-task-assignment.md) 9.2〜9.3、[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.2、15.1、16.1
- 対応AC：AC-03、AC-04、AC-07
- 親チケット：AWOP-09-03-C0
- 関連親チケット：AWOP-09-03
- 依存：AWOP-04-03、AWOP-04-04-D1、AWOP-06-04、AWOP-09-01（すべて`DONE`）、AWOP-09-03-C0-I2の固定source／binding契約、AWOP-09-03-C0-I4の固定producer契約
- 所有Repository：`awop-control-plane`

## 目的

新規のSupervisor承認済みTask PlanをProduction経路で受理するとき、Control ServerがTask Group identityとdisplay sourceをserver-ownedに確定し、Task Group、子Task、I2のdurable display bindingを一つのTransactionへ接続する。

## Write Scope

- `src/control-server/persistence/task-plan-repository.ts`（`persistPlan`内のTask Group作成と、作成ContextからのGroup identity／display source確定だけ。I4が追加した`persistTask`の既存Group関連付け、`produceTaskGroupDisplayBinding`、Read処理は変更しない）
- `src/control-server/request/supervisor/requester-runner-supervisor.ts`（Production Supervisor composition rootからserver-owned Task Group creation factoryを渡す最小接続だけ。I4の`worker-task-proposal-production-composition.ts`は変更しない）
- `src/control-server/task-assignment/task-group-production-factory.ts`（新規。Project、Task Plan、Contract Version、Task Group、display sourceのserver-owned作成Contextを検証・発行するFactoryだけ）
- `tests/unit/awop-09-03-c0-i5-task-group-production-creation.test.ts`
- `tests/integration/awop-09-03-c0-i5-task-group-production-creation.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-03-C0-I5/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

I2の`task-group-dashboard-display.ts`／`task-group-dashboard-display-source.ts`と既存Schema／Migration、I4の既存producer／association helperは参照専用とし、同じProject／Task GroupのportとTransactionを利用する。既存のserver-owned creation Contextだけではdisplay sourceを確定できない場合、I5へSchemaを追加せず`partial` Reportで必要なsource／persistence Ticketを返す。

上記以外のPath、特に`supervisor-proposal-validation.ts`、`worker-task-proposal-production-composition.ts`、`explore-result-acceptance.ts`、Dashboard Route／serializer、C0のWeb、I2／I3の既存差分、Task GroupのClaim／Lease／Reservation／Assignee／状態遷移、Runner、Transport、Protocol、GitHub／Provider接続、共有設定、Ticket status、README、`EXECUTION_ORDER.md`、mainは変更しない。

## 対象

- [ ] Supervisorが承認済みContract VersionとProject-scoped server snapshotを再確認し、Task PlanごとのTask Groupを必要な場合だけ一度作成する
- [ ] Task Group ID、Project ID、Task Plan ID、Contract Version ID、display sourceをcaller、Browser、URL、Plan ID／Task IDの推測から独立したserver-owned Contextとして確定する
- [ ] 新規Task Group row、子Task association、I4 producerによるI2 display bindingを同じPrisma Transactionへ接続し、commit前のbindingを公開しない
- [ ] 同一Proposalのretry、重複送信、crash後の再開、既存Groupへのassociationが同じserver-owned identityへ収束し、Group／Task／bindingを二重作成しない
- [ ] 既存Task Groupの子TaskごとのAssignee、Claim、Lease、Reservation、Queue、lifecycleを変更せず、Task Group自体へAssigneeを設定しない

## 対象外

- I2のRead／binding Model、I3のOperation／Cancel Read、I4の既存association／producer helperの再実装
- 新しい公開API、Browser／UI入力、Task Group名のcaller fallback、URL／IDからの表示値生成
- Task Groupの業務状態、子Task assignment、Claim、Lease、Reservation、Queue、Cancel、Remote操作の変更
- Control ServerからGitHub／Providerへの直接接続、Runner／Transport／Protocolの変更
- C0-I1のRoute／serializer、C0／C1／C2のWeb、AWOP-09-03親の受入、親PR作成またはMerge

## 受け入れ条件

- [ ] ProductionのSupervisor Task Plan経路が、server-owned creation Contextから一つのTask Groupを作成し、同じProject／Task Plan／Contract Versionを持つ子TaskとI2のdisplay bindingをcommit後に再読できる
- [ ] Task Group、子Task、display bindingのいずれかが失敗した場合、同じTransactionをrollbackし、半端なGroup／Task／bindingを成功扱いにしない
- [ ] retry、duplicate、crash／再開、out-of-orderの通知または再送が一つのProject-scoped Group／bindingへ収束し、既存行を二重作成しない
- [ ] Project不一致、Task Plan／Contract Version不一致、古い／欠落したserver snapshot、cross-task／cross-project mismatch、未検証display sourceはfail-closedで拒否する
- [ ] display sourceにCredential、Token、Secret候補、絶対Path、Raw Log、Command出力を保存せず、名前が不明または安全性を検証できない場合は推測値で成功しない
- [ ] Task Group自体にAssigneeを設定せず、既存の子Task assignment／lifecycle／Reservation不変条件を維持する
- [ ] Control ServerはGitHub／Providerへ直接接続せず、I4のproducer portからLocal Runner／Finalizer／Transport境界を越えない

## 検証

- [ ] Unit Test：server-owned creation Context、同一Project／Plan／Contract、duplicate／retry／crash、stale／欠落、cross-project／cross-task mismatch、redaction、Task Group Assignee不変性
- [ ] 専用`awop_test` DB Integration：Fresh Migration上のSupervisor Production経路、Group／Task／binding同一Transaction、rollback、crash recovery、重複再送、out-of-order、既存Group associationをskipなしで確認する
- [ ] DB IntegrationでGroup／Task／bindingのcommit前不可視性、再読時のProject／Plan／Contract／Task identity一致、既存assignment／lifecycle不変性を確認する
- [ ] `npm run db:validate`、対象Typecheck、対象Lint、architecture／boundary検査、`git diff --check`
- [ ] 変更後のControl Plane CI gateで対象Test、Typecheck、Lint、Buildが成功することを同一Snapshotで確認する
- [ ] `implementation-tasks/13-decisions/TRACEABILITY.md`にcreation factory、display source、binding、DB／CI Evidenceの対応を記録する

## 実装メモ

既存のTask Group作成入口がないため、I4のpartial Reportを根拠に本Ticketを追加した。display sourceの信頼元は、Control ServerがProject／Task Plan／Contract Versionと照合したSupervisorの承認済みcreation Contextに限定する。既存のserver-owned durable sourceを再利用できない場合だけ最小Schema／Migrationを追加し、既存行の未確定値をID、URL、caller入力で補完しない。

I4の既存Task Group associationとproducer portを先に固定し、本Ticketは未実装の新規Group作成境界だけを所有する。I4と同じPathを変更する場合も、I4のassociation／binding helperと本Ticketの`persistPlan` creation blockを同時に別Workerで編集しない。

## Coordinator開始ゲート（2026-09-17）

- AWOP-04-03、AWOP-04-04-D1、AWOP-06-04、AWOP-09-01は`DONE`であり、I2のsource／binding契約とI4のproducer契約は実差分として固定されている。I2／I4の全受入完了は待たず、契約依存として利用する。
- I4は既存Group rowのassociation／binding helper、I5は`persistPlan`の新規Group creation blockとFactoryに分け、同一Function／同一Symbolを並行編集しない。I3はRead adapterだけを編集中で、I5のWrite Scopeとは非重複である。R2はRemote target binding／Fixtureだけを編集中で、I5と非重複である。
- Task Group自体のAssignee、Claim、Lease、Reservation、Queue、状態遷移、Browser／UI入力、Remote接続をScopeから除外し、既存契約を再利用する。I2所有のSchema／Migrationへ不足がある場合はWorkerが理由と必要な別TicketをReportする。
- 専用`awop_test` DB、対象Typecheck／Lint、architecture、CI gate、`git diff --check`を受入前提とし、Worker Host／Transport／`db:generate`の実行エラーは業務Blockerへ昇格しない。
- 依存、Gate、非重複Scopeを確認したため、I5を`READY`へ昇格する。次のDispatchで`IN_PROGRESS`へ遷移させる。

## Coordinator Dispatch再確認（2026-09-18）

- I4のattempt-04完了Reportと専用DB Evidenceを確認後、I5を`none`／`control-plane`でDispatchしようとしたが、I4が`IN_PROGRESS`のまま`task-plan-repository.ts`をWrite Scopeに保持しているため、Toolingが`write_scope conflicts with AWOP-09-03-C0-I4`として拒否した。これはI5の業務Prerequisite不足ではなく、同一共有WorktreeのScope保護である。
- I4は既存Group association／binding producerを完了扱いにできる範囲で受入し、新規Group creationのI5 Scopeを解放する。I5はREADYのまま、I4の受入後に同じPathのcreation blockだけをDispatchする。親C0、C0-I1、I5は完了扱いにしない。

## Coordinator実Dispatch記録（2026-09-18、attempt-01）

- I4を既存Group association／producerのScopeに限定して`DONE`へ受入し、I5の`task-plan-repository.ts` creation blockとFactoryの非重複Scopeを再確認した。I2／I3／I4の固定契約を利用し、I5を`none`／`control-plane`でWorker-1のattempt-01へDispatchした。
- I5は新規Group creation、同一TransactionのGroup／Task／binding接続、retry／duplicate／crash／out-of-order収束、既存assignment／lifecycle不変性だけを対象とする。I2／I3／I4の既存Path、R2、C0-I1、Web、Schema／Migrationの追加変更は行わない。
- I5のReport、専用`awop_test`、CI／Traceability Evidenceを確認するまで、C0-I1 retry、C0親受入、C1／C2、AWOP-09-03親の完了判定は保留する。

## Coordinator収集・専用DB検証記録（2026-09-18、attempt-01）

- Worker-1のReport `implementation-tasks/runtime/worker-host/worker-1/AWOP-09-03-C0-I5/attempt-01/coordination-report.json` を確認し、`_collect AWOP-09-03-C0-I5` を実行した。結果は`REVIEW / partial`、Worker-1は`IDLE`である。
- Report上の変更PathはWrite Scope内の5件（`task-plan-repository.ts`、`requester-runner-supervisor.ts`、I5 factory、I5 Unit／Integration Test）で、I2／I4の既存所有Path、Schema／Migration、Web、Runner、Transport、Protocolへの追加変更はない。
- Worker検証は対象Typecheck、Lint、Build、`db:validate`、architecture、`git diff --check`、I5 Unit 8/8、Compiled Unit 8/8を通過した。Worker側のIntegrationは専用DB未接続のため3件skipであり、受入Evidenceには採用しない。`db:generate`のEPERMとwrapper環境差は業務Blockerへ昇格しない。
- Coordinatorが秘密値を出力しないloopback専用`awop_test`ガード付きでI5 Integrationを実行した結果は、3 tests中2 pass、1 fail、skipなし。失敗はProduction経路のTask Group creation前に`TASK_GROUP_PRODUCTION_FACTORY_INPUT_INVALID`（field=`taskPlan.updatedAt`）を`TASK_PLAN_REPOSITORY_INVARIANT_VIOLATION`へ変換したものだった。DB／Worker Hostの停止ではなく、明示したcreation timestampと永続Task Planの`updated_at`の順序不整合を解消する実装／試験が必要である。
- したがってI5は`IN_PROGRESS`のまま受入不可とし、同一Ticketのretryで、server-owned creation ContextがDB時刻の揺らぎで不正に拒否されないこと、Group／child Task／I2 bindingのatomicityとreplayを専用DBでskipなし確認する。C0-I1 retry、C0親、AWOP-09-03親の完了判定は保留する。

## Coordinator収集・専用DB再検証記録（2026-09-18、attempt-02）

- Worker-1のReport `implementation-tasks/runtime/worker-host/worker-1/AWOP-09-03-C0-I5/attempt-02/coordination-report.json` を確認し、`_collect AWOP-09-03-C0-I5` を実行した。結果は`REVIEW / partial`、Worker-1は`IDLE`である。
- attempt-02はTask Planの初期`updatedAt`を明示保存し、前回のDB clock逆転を修正した。変更Pathはattempt-01と同じI5の5件内で、Unit 8/8、対象Typecheck、Compiled Build、Lint、`db:validate`、architecture、`git diff --check`を通過した。
- Coordinatorの専用loopback`awop_test`実行は3 tests中2 pass、1 fail、skipなし。時刻境界は解消したが、同一入力を2回目に`create`したreplayで`TASK_PLAN_REPOSITORY_VERSION_CONFLICT`が発生した。失敗位置は`persistPlan`の既存Task比較（`persistedTask.scope`と正規化済み入力をJSON文字列で比較する分岐）であり、PostgreSQL JSONBのObject key orderに依存しない構造比較と、同一Group／Task／bindingへの収束を再確認する必要がある。
- I5は`IN_PROGRESS`のまま受入不可とし、同一TicketのretryでDB JSONBの正規化、duplicate／retry replay、atomic rollback、commit後再読をskipなしで確認する。`_accept`／`_block`、C0-I1 retry、C0親、AWOP-09-03親の完了判定は保留する。

## Coordinator収集・専用DB再検証記録（2026-09-18、attempt-03）

- Worker-1のReport `implementation-tasks/runtime/worker-host/worker-1/AWOP-09-03-C0-I5/attempt-03/coordination-report.json` を確認し、`_collect AWOP-09-03-C0-I5` を実行した。結果は`REVIEW / partial`、Worker-1は`IDLE`である。
- attempt-03はPlan／Taskのscopeを正規化して比較し、PostgreSQL JSONBのobject key orderに依存しないreplayを追加した。Unit 8/8、対象Typecheck、Compiled Build、Lint、`db:validate`、architecture、`git diff --check`を通過した。変更PathはI5の5件内である。
- Coordinatorの専用loopback`awop_test`実行は3 tests中3 pass、skipなし。Group／child Task／I2 bindingの同一Transaction作成、commit後の再読、duplicate replayでの二重作成なし、I4 binding失敗時のrollback、既存Group associationを確認できた。
- ただし、現行IntegrationのEvidenceはSupervisorからの実Production handoffそのもの、crash／再開、out-of-order通知、commit前不可視性を個別にはカバーしていない。I5の全ACとVerificationを満たす最終Report、同一SnapshotのCI gate、Traceability更新まで受入を保留する。
- I5は`IN_PROGRESS`のまま受入不可とし、次のretryで不足Evidenceを追加または既存実装で明示確認する。`_accept`／`_block`、C0-I1 retry、C0親、AWOP-09-03親の完了判定は保留する。

## Coordinator収集・専用DB・CI検証記録（2026-09-18、attempt-04）

- Worker-1のReport `implementation-tasks/runtime/worker-host/worker-1/AWOP-09-03-C0-I5/attempt-04/coordination-report.json` を確認し、`_collect AWOP-09-03-C0-I5` を実行した。結果は`REVIEW / partial`、Worker-1は`IDLE`である。
- Worker側はI5 Unit 9/9、Supervisor handoff、replay／restart、visibility、rollback recovery、duplicateの検証を追加し、対象Typecheck、Build、Lint、`db:validate`、architecture、`git diff --check`を通過した。変更PathはI5 Write Scope内の5件である。
- Coordinatorの専用loopback`awop_test`実行は5 tests中5 pass、skipなし。Supervisor handoff、同一TransactionのGroup／child Task／I2 binding、commit前不可視性、commit後再読、duplicate／restart replay、binding失敗rollbackを確認した。
- 同一Snapshotで`NODENV_VERSION=24.14.0 RUN_DATABASE_INTEGRATION=0 nodenv exec npm run check`を実行した。architectureはvalid、file-sizeは既存`package-lock.json` warning 1件、Lintは既存warning 2件・error 0件、Typecheckとcompiled Buildは成功した。全体Testは1228件中1048 pass、2 fail、178 skipで、失敗2件はいずれもI5と無関係なPrisma baselineがruntime worktree内の`node_modules/.bin/prisma`不足（ENOENT）で失敗したものだった。
- `build:web`は`APP_BASE_URL=http://localhost:3000`を明示して再実行したが、runtime worktree内で`next/package.json`を解決できない既存のhoisted／workspace依存差により失敗した。I5専用Integration／対象Buildの失敗ではないが、要求されたControl Plane CI gateをgreenとは扱わない。
- 以上をTraceabilityへ`PARTIAL / NOT_ACCEPTED`として記録し、I5は`IN_PROGRESS`のまま受入不可とする。CI gateの外部／正規環境Evidenceが揃うまで`_accept`／`_block`、C0-I1 retry、C0親、AWOP-09-03親の完了判定は保留する。

## Coordinator収集記録（2026-09-18、attempt-05）

- Worker-1のReport `implementation-tasks/runtime/worker-host/worker-1/AWOP-09-03-C0-I5/attempt-05/coordination-report.json` を確認し、`_collect AWOP-09-03-C0-I5`を実行した。結果は`REVIEW / partial`、Worker-1は`IDLE`である。
- Reportはattempt-04までのI5実装と局所Validationを引き継ぎ、Worker環境では専用DB 5件skip、最終CI／Traceability未完了としている。これらはWorker側の未実行報告であり、Coordinatorが同一Snapshotで取得した専用`awop_test` 5/5 passとTraceability `PARTIAL / NOT_ACCEPTED`の記録を置き換えない。
- I5は`IN_PROGRESS`のまま受入不可とする。正規CI gateがgreenとなるまで追加の`_accept`／`_block`は行わず、C0-I1 retry、C0親、AWOP-09-03親の完了判定も保留する。

## Coordinator収集記録（2026-09-18、attempt-06）

- Worker-1のReport `implementation-tasks/runtime/worker-host/worker-1/AWOP-09-03-C0-I5/attempt-06/coordination-report.json` を確認し、`_collect AWOP-09-03-C0-I5`を実行した。結果は`REVIEW / blocked`、Worker-1は`IDLE`である。
- Reportでは、Worker環境プロファイルが`local-test-db`のsourceを利用不可または安全でないと判定し、Codex exec開始前に終了している。変更Path、製品実装、Validation結果はなく、専用`awop_test`の失敗やI5の業務Prerequisite不足を示すものではない。
- したがって、このattemptの`blocked`はTicketを`BLOCKED`へ遷移させる外部／業務Blockerではなく、再実行可能な実行条件である。I5は`IN_PROGRESS`のまま保持し、`_block`／`_accept`は行わない。`none`環境で同一Ticketを再Dispatchし、専用DB／CI gate／Traceabilityの未確認事項を継続して確認する。

## Coordinator収集記録（2026-09-18、attempt-07）

- Worker-1のReport `implementation-tasks/runtime/worker-host/worker-1/AWOP-09-03-C0-I5/attempt-07/coordination-report.json` を確認し、`_collect AWOP-09-03-C0-I5`を実行した。結果は`REVIEW / partial`、Worker-1は`IDLE`である。
- Reportの変更PathはI5 Write Scope内の5件で、Unit 9/9、対象Typecheck／compiled Test、Lint、Prisma schema validation、architecture、file-size、`git diff --check`は成功した。専用Integrationは5件skipであり、Worker側のskip結果は受入Evidenceに採用しない。
- Coordinatorがattempt-04と同じI5 Snapshotで取得済みの専用loopback `awop_test` 5/5 pass、skip 0（Supervisor handoff、同一Transaction、commit前不可視性、再読、duplicate／restart replay、rollback）は有効なままである。正規Control Plane CI gateはruntime依存物の欠落によりgreenとは扱えず、I5は`IN_PROGRESS`のまま保持する。
- 変更差分、専用DB／CI／Traceabilityの受入条件をすべて再確認するまで、`_accept`／`_block`、C0-I1 retry、C0親、AWOP-09-03親の完了判定は行わない。

## Coordinator最終確認Dispatch（2026-09-18、attempt-08）

- I5を`IN_PROGRESS`のまま、R1（AWOP-07-12）とWrite Scopeが重複しないこと、I2 Migration修正を含む現行Group Snapshotを利用すること、既存Coordinator専用DB 5/5 Evidenceを保持することを確認した。Worker-2へ`none`／`control-plane`でattempt-08をDispatchした。
- attempt-08はI5の既存5 Path、Supervisor Production handoff、Task Group／child Task／I2 bindingのatomicity、retry／duplicate／crash／out-of-order、専用DBと局所Validationの最終Reportだけを対象とする。I2／I3／I4、Schema／Migration、Web、R1、Ticket status、mainは変更しない。
- Report、最終PR #57 CI、専用`awop_test` 5/5、TraceabilityとACの突合が完了するまでI5を受入せず、C0-I1、C0親、AWOP-09-03親の完了判定を保留する。

## Coordinator Report回収（2026-09-18、attempt-08）

- Runtime Rootの`worker-host/worker-2/AWOP-09-03-C0-I5/attempt-08/coordination-report.json`を確認し、`_collect AWOP-09-03-C0-I5`を実行した。結果は`REVIEW / partial`で、Worker-2はIDLEへ戻った。変更PathはI5 Write Scopeの5件で、既存I5実装に追加変更はない。
- Worker ReportのUnit 9/9、対象Typecheck、Compiled Build、Lint、`db:validate`、architecture、file-size、`git diff --check`は成功した。Worker環境の専用DBは未接続で、`db:generate`を含むwrapperは既知のEPERMにより完遂できなかったため、Coordinator Evidenceで補完する。

## Coordinator専用DB再検証（2026-09-18、attempt-08最終Snapshot）

- root `.env`の変数参照を値として出力せず展開し、`TEST_DATABASE_URL`がloopbackの専用`awop_test`であることをGuard確認した。現行I5実装とI2 Migration修正を含む同一Runtime Snapshotで専用Integrationを実行した。
- I5 Integrationは5 tests中5 pass／0 fail／0 skipped。Supervisor Production handoff、Group／child Task／I2 bindingの同一Transaction、commit前不可視性、commit後再読、duplicate／restart replay、binding failure rollbackを確認した。
- PR #57のControl Plane CI run `35303571519`（head `b122526`）は全Gate成功済みである。ただしRuntime規約上、Worker outcome=`completed`の最終Reportが未取得のためI5は受入前の`IN_PROGRESS`を維持する。

## Coordinator最終完了Report再Dispatch（2026-09-18、attempt-09）

- attempt-08のpartialは業務Blockerではなく、Worker環境で専用DBを実行できなかった実行条件による未完了Reportである。I5の5 Path、専用DB 5/5 Evidence、PR #57 CI成功、Traceabilityの未完了状態を保持し、同一Ticketのcompleted Reportだけを`none`／`control-plane`でIDLE Workerへ再Dispatchする。
- attempt-09ではI5の既存実装・Unit／Integration Test・Schema／Migration・I2／I3／I4・R1・Webを変更しない。Report到着後に実差分、AC、専用DB Evidence、CI、Traceabilityを最終突合し、C0-I1 retryを開始する。

## Coordinator受入（2026-09-18、attempt-09）

- attempt-09の`completed` Reportと実差分を確認し、変更Pathはなく、I5 Write Scope内の既存5 Pathをそのまま受入対象とした。Unit 9/9、compiled Test、Control Plane Test Typecheck、repository compiled build、対象Lint、`db:validate`、architecture、file-size（warning 1／failure 0）、`git diff --check`を確認した。Worker環境のDB未接続は業務Blockerとは扱わない。
- Coordinatorが同じI5／I2最終Snapshotで専用loopback `awop_test` Integrationを5/5 pass・skip 0として確認した。Supervisor Production handoff、Group／child Task／I2 bindingの同一Transaction、commit前不可視性、commit後再読、duplicate／restart replay、binding failure rollbackを検証した。
- 親PR #57のControl Plane CI run `35303571519`（head `b122526`）は全Gate成功済みで、I5の実差分・AC・専用DB Evidence・CI Gate・Traceabilityを突合した。`AWOP-09-03-C0-I5`を`DONE`として受入し、依存するC0-I1を開始可能とする。親`AWOP-09-03`はC0-I1、C0、C1、C2と親AC受入まで`IN_PROGRESS`を維持する。
