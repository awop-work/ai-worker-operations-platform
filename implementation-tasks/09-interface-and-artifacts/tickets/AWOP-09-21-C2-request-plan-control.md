# AWOP-09-21-C2: Request会話と初期Task計画をControl Planeへ接続する

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/03-request-contract.md`（03-request-contract、04-workflow、12-acceptance-scenarios AC-01／AC-02、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C0、AWOP-09-21-C1
- 所有Repository：`awop-control-plane`

## 目的

Request会話と初期Task計画をControl Planeへ接続する。

## Write Scope

- `src/control-server/request/`
- `src/control-server/request/supervisor/`
- `src/app/api/projects/[projectId]/requests/`
- `src/control-server/persistence/task-plan-repository-contract.ts`
- `src/auth/server-production-runtime.ts`
- `tests/`

## 対象

- [x] Web ChatとRunner CLIの会話をRequester本人のRunner上のSupervisorへ配送し、質問・回答・承認を開始した入口へ返す
- [x] 承認済みTask Contractから初期Task Plan／Task Group／Taskを冪等に作成する
- [x] 計画Roleの参加者による範囲内の見直しを受け、Goal・AC・許可範囲の変更はRequester再承認へ送る

## 対象外

- Web／CLI表示実装、Task Contract範囲外の暗黙変更

## 受け入れ条件

- [x] Web開始／CLI開始の両入口を同じControl Planeの認可・永続化へ接続し、固定契約またはMock Runnerで承認と初期Task作成を確認できる。実接続は親Ticketで確認する
- [x] 本番Request経路でC2制御をCompositionから解決し、C2対象操作が旧Request APIへ黙って迂回しない
- [x] Runnerオフライン時は理由付き待機となり、別利用者のRunnerへ承認前Requestを渡さない
- [x] 無権限、Project越境、古いContract Version、重複結果を拒否する

## 検証

- [x] 会話・承認・初期TaskのIntegration／DB Gate
- [x] オフライン・再送・Version競争の否定系

## 実装メモ

所有Repositoryは`awop-control-plane`。正式Ticketの受入済み仕様を正本とし、該当Repositoryの既存PRとmainの競合状態、Group Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。

## Coordinator Review（readiness）

C0のRunner会話契約とC1の固定Role・追加Role認可はDONE。C2のRequest／Supervisor／Task Plan Scopeは現在のControl Plane差分（受入済みC8・C10）と重ならず、同Repositoryで実行中のWorkerもいない。Group Branch `coordination/awop-09-21-implementation`を維持し、Workerは通常の局所検証を行う。`local-test-db` Worker Profileが利用できないため、必須DB GateはCoordinatorが専用`awop_test`で実施する前提でREADYとする。

## Coordinator Review（attempt 1）

Reportを回収し、Workerが報告した6 Pathを実差分で確認した。Typecheck、focused Lint／Unit Test、Request API integration test、差分CheckはReport上で成功しているため、実行結果は保持する。

ただし、`requestPlanControl`はRequest Route Dependencies上でoptionalであり、未設定時はRequest作成・会話・承認が従来の`RequestApi`経路へフォールバックする。Control Plane sourceで参照元を確認したが、`requestPlanControl`を生成・注入する本番Compositionはなく、Production RuntimeもC2制御を登録していない。これではWorker成果の本番Request経路に届かず、ACを満たさない。Production Compositionへの配線と、その経路を通るTestを追加する。

Ticket必須の会話・承認・初期Task Planに関する専用DB Gateも未実施で、Worker ReportはCoordinatorによる実DB Gateを後続確認としている。専用`awop_test` Gateを再Dispatch後の差分で実行する。C2は`IN_PROGRESS`のままとし、受入しない。

## Coordinator Review（attempt 2）

Reportと実差分を確認した。Production RuntimeにC2 dependency validationを追加し、Production Request RouteがC2制御なしでは解決されないようにした。Worker報告のWeb／Control Plane Typecheck、Test compile、8 focused Unit Test、Lint、差分Checkは成功している。

ただし、変更されたProduction Composition Testは実行できず、WorkerはTest bodyより前に`src/shared/contracts`を参照する既存Loaderで停止したと報告した。加えて、差分にはC2専用のDB Integration Testがなく、Unit Testのin-memory Portでは永続化・Transaction／再送のGateを代替できない。Ticket必須Gateを満たす、実行可能なProduction Request composition確認と、Requester会話・承認済み初期Task Plan作成／重複再送を含む専用`awop_test` Integration Testが必要。全体Repository回帰は最終統合Gateへ委譲できる。

C2は`IN_PROGRESS`を維持し、attempt 3で上記のGate対象を追加する。Coordinatorが専用DB Testを実行する。

## Coordinator Review（attempt 3）

Worker ReportとC2対象差分を確認し、専用`awop_test`をリセットしてC2 DB Integration Testを実行した。全Migrationの適用とTest用接続Guardは通過し、会話・承認・初期Task Plan作成と再送検証のTest本体は後片付けまで進んだ。ただし、`cleanupFixture`がappend-only制約のある`audit_events`を削除しようとして失敗した。`audit_events.project_id`はProject削除もRESTRICTするため、現行Cleanupはこの永続化Testと両立しない。追記専用制約を迂回せず、専用Test DBの分離・リセットを使うFixture後片付けへ直し、C2 DB Gateを再実行する。DB Gateは不合格のためC2を受入せず`IN_PROGRESS`を維持する。

## Coordinator Review（attempt 4）

Reportとattempt 4のTest差分を確認した。C2専用Integration Testは行単位でのappend-only `audit_events`削除をやめ、loopback `awop_test`だけを対象にしたResetをTest後に実行する。Control Plane指定のNode 24でTest前後に専用DB Resetを行い、C2 Integration Test 2件、Unit Test 8件、Production Composition Test 1件が通過した。

ただし、Production Composition TestはTest内で`createRequestPlanControl`を構築し、手動作成した`request` bridgeとして注入している。実際のProduction Runtimeを確認すると、`createProductionAuthServerRuntimeOwner`は任意の`runtimeOptions.request`を転送するだけで、既定CompositionはC2制御やRequest bridgeを生成しない。`configureProductionAuthServerRuntime`の本番Call Siteもなく、`instrumentation.register`の既定経路ではRequest bridgeがCompositionに登録されない。Production RuntimeのFail Closed検査は注入済みbridgeの形を検査するだけで、実経路を構成しない。C2制御を実アプリケーションCompositionから解決できる配線と、それを明示的なTest Overrideに依存せず確認するTestが残る。DBゲートは通過したがComposition ACが未達のため受入せず、`IN_PROGRESS`を維持する。

## Coordinator Review（attempt 5）

completed Reportを回収し、報告されたC2の10 Pathと実差分を確認した。Production Runtime既定経路が共有Prisma ClientからRequest Compositionを生成し、Request RouteのProduction resolverがC2 bridgeを必須とする。旧Request APIへの経路はProduction resolverでは成立しない。既定Runtime bridgeのUnit Test 11/11、Production Composition Test 1/1が通過した。Unit TestではWeb／CLI共通dispatch、Requester本人のRunner選択、Offline時の理由付きWAITING、Binding不一致、再送・重複、古いContract／Session、Task Plan Scope、Planner RoleとRequester再承認を確認した。

最終Role認可修正を含むSnapshotで、専用loopback `awop_test`のみをResetし、C2 Integration TestをNode 24で実行した。全Migration適用後、会話・承認・初期Task Group／Task作成と再送を2/2成功、0失敗、0 skipで確認し、Test後Resetも成功した。`npm run typecheck:control-plane-tests`、`npm run build:control-plane-tests`、Web型検査、DB検証、Lint、Architecture／File Size Check、`git diff --check`はWorker Report上で成功し、Unit・Production Composition・DB Gate・差分CheckをCoordinatorが再確認した。

C2の共通Control Plane境界とMock Runner Gateは完了。実RunnerへのTransport接続とWeb／CLIの表示・入口の接続はAC記載どおり親Ticket／後続Ticketで確認する。全ACと本Ticketの必須Gateを満たしたため、Coordinator受入へ進める。
