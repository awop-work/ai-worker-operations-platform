# AWOP-09-19-C23: Project初期解析のTask相関を解消する

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：[08](../../../requirements/08-maps.md) 13.7〜13.8、[02](../../../requirements/02-project-access.md) 4.3
- 対応AC：REQ-08-13.7、REQ-08-13.8のDraft保存・提出、AWOP-09-19-C20
- 依存：AWOP-09-19-C18、AWOP-09-19-C11-D2、AWOP-09-19-C12
- 所有Repository：`awop-control-plane`

## Dispatch準備

C18／C11-D2／C12はDONE。既存Baseline初期解析RouteはtaskIdを必須とし、`AnalysisBinding.task`は同じProject内のTaskを参照する。要件08 §13.7の初期解析はTask作成前のProject Admin操作であり、新規ProjectにはTaskがない。Web側で合成したIDはDB上のTaskを指さず、初回解析を開始できない。対象Repositoryと接続済みRunnerを確認するProject Adminの明示操作として、通常のTaskを事前に要求しないAPI実行経路を整える。Group Branchは`coordination/awop-09-19-ui-review-followup`。専用PostgreSQL Integration Gateは受入に必須だが、利用できないWorker profileは実装Dispatchを妨げない。Coordinatorが受入前にGateを実行する。

## 目的

新規Projectで通常Taskがまだなくても、Project AdminがRepositoryのBaseline初期解析をControl PlaneのRunner委任境界まで安全に開始し、Draft Lifecycleを利用できるようにする。

## Write Scope

- `src/app/api/projects/[projectId]/baseline-analysis/`
- `src/control-server/analysis/`
- `src/control-server/persistence/`
- `src/control-server/task-assignment/`
- `prisma/schema.prisma`
- `prisma/migrations/`
- `tsconfig.control-plane-tests.json`
- `.github/actions/run-product-database-gates/action.yml`
- `tests/baseline-analysis-api/`
- `tests/integration/baseline-analysis-api/`
- `tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts`
- `tests/integration/awop-09-03-c0-i1-project-dashboard-read.test.ts`

## 対象

- [ ] Browserから未作成の通常Task IDを渡さずにProject初期解析を開始できるようにする
- [ ] 初期解析用の永続CorrelationとRunner委任を、Project・Repository・Runner・Actorへ安全に結び付ける
- [ ] 既存のRead-only解析、Draft保存、Project Adminの開始権限、Runner状態とRepository／Branch検査を保つ
- [ ] 初期解析のCorrelationが通常Taskの一覧・割当・状態遷移を誤って作らない境界を決める

## 対象外

- Analyzer／Runnerの新規実装、実Session配送（C25〜C27）、解析内容の変更、Baselineへの直接反映
- 通常TaskのContract、作成、表示、割当、実行経路の仕様変更
- Browser UIの実装（C20でAPI接続を修正する）
- Repository連携の追加・変更

## 受け入れ条件

- [x] 通常Taskがない新規Projectでも、Project AdminがRepository・基準Branch・接続済みRunnerを対象に初期解析を委任Portまで開始できる
- [x] Callerが合成したTask IDを受け入れず、DBのProject／Repository／Runner境界とRunner委任に使える永続Correlationを使う
- [x] 初期解析は明示操作だけで開始し、read-onlyのままDraftへ保存する。Baselineへ直接適用しない
- [x] Viewer／Member／未認証／別Projectの入力、未設定Branch、Offline／未接続Runner、Repository不一致を拒否する
- [x] 二重送信、並行開始、再試行で不要な重複CorrelationやControl Planeの重複委任Claimを作らず、既存Draftへの再開方法を返す。Runner側の実行冪等性はC26で受け入れる
- [x] 初期解析のための内部Correlationが通常Taskとして利用者のTask一覧へ現れず、通常Taskの状態・割当・件数を変更しない
- [x] TaskなしCorrelationを保存した後もProject DashboardのMap概要を読み取れ、通常Task数や一覧を増やさない
- [x] Migration、Schema、Authorization、FK、重複処理を含む専用PostgreSQL Integration Test、関連Unit／Route Test、Typecheck、Lint、差分checkが通る

## 検証

- [x] Route／DomainのProject Admin許可とその他Role拒否
- [x] 初回Projectで通常Taskなしの解析開始とRunner委任Portへの入力
- [x] 専用PostgreSQLでForeign Key、Project越境、重複開始、並行開始、再試行、Draft保存を確認する
- [x] TaskなしBindingのDashboard読取と別Service instanceでの再試行を確認する
- [x] Draft作成でBindingをCLAIMEDにした直後の開始再試行が重複委任を作らず、既存Draftへの再開を返すことを確認する
- [x] Typecheck、対象Lint、関連Test、`git diff --check`

## 実装メモ

既存InitialAnalysis、Runner delegation、AnalysisBinding、Baseline Draft Lifecycleを再利用する。Correlationの実装方式は既存PersistenceとRunner Contractに合わせる。Project操作に利用者による通常Task作成を要求したり、実在しないIDでForeign Keyを迂回したりしない。初期解析に内部Task Correlationが必要な場合は、Project Scopeで所有し、利用者が作成・割当する通常Taskと混在しない設計にする。境界を満たすため他RepositoryのContract変更が必要と判明した場合は、Coordinatorへ依存Ticket案を返し、Scopeを無断で拡張しない。

## Coordinator Review

- attempt-01はWorkerのlocal-test-db profile unavailableによりCodex exec開始前にblocked。変更Pathなし。Ticket Blockerではなく環境profile起因としてcollectし、TicketはIN_PROGRESSで維持。
- attempt-02は通常profileで再Dispatchしたが差分なし。CoordinatorのWrite ScopeにAnalysisBinding／BaselineDraft Persistenceが不足していた。`AnalysisBinding` snapshot validationは同ProjectのEXPLORE TaskとTaskRepositoryも要求するため、Project初期解析を通常Task作成前に開始するCorrelation境界と併せて実装できるようScopeを拡張。専用PostgreSQL GateはWorker profileに関わらずCoordinator受入時に実行する。
- attempt-03はTaskなしCorrelation・重複抑止・Draft保存／編集／提出の実装と局所Validationを報告。Reportにcommit SHAがなく、通常の所有Repositoryから差分を確認できないためReviewは継続。Group Branchのcommit提出を依頼してattempt-04をDispatch。TaskなしDraftのAdmin Confirmは既存Task所有Evidenceで安全停止するため、C24で別途実装する。
- attempt-04はcommit `8aae07d444d8d828172be0ef6a051306a60a51ee` の17 Pathと局所Validationを確認した。`project-dashboard-read-model.ts` の `readAnalysisBindingRow()` はTaskなしBindingのnull `taskId`へ無条件に `safeIdentifier()` を適用するため、Dashboard Map概要が失敗する。`InitialAnalysis.delegatedBindingIds` はプロセス内Setであり、別Service instanceで同一Bindingを再委任し、委任中の並行要求は先行委任が失敗してもSTARTEDを返し得る。専用DB TestはTaskなしBinding保存・同一instance内の再試行・Draft作成を中心とし、Project越境、Branch未設定、別instanceでの再試行は未検証。受入条件を満たす修正とTestを依頼し、専用PostgreSQL Gateは修正後のSnapshotで実行する。
- attempt-05はcommit `e19ff1e8ebdd439c20c4e30e2ce21b6f8f03085c` のDashboard null対応と同一instance内の並行委任待ちを確認。別instanceの重複防止はRunner側の冪等性Contractへ委ねるが、現行Runner／Protocol Group Branchに `analysisBindingId` の実装経路はない。加えた`tests/integration/baseline-analysis-api/taskless-correlation.integration.test.ts`は通常のTest tsconfigとProduct DB Gate actionに含まれず、専用DB Gateとして実行不能。CLAIMED後の開始再試行は新しいBindingを作り得る。Test接続と再開境界をC23で修正し、Runner実装側の依存は別Ticketへ分ける。
- attempt-06はcommit `6a47ea22604fd22b81d8588b86ff615e1baaaf04` で永続Runner委任Claim、CLAIMED後も残るCorrelation Key、専用DB TestのCompile／CI Gate登録を追加した。Coordinatorの隔離Worktreeで`npm run db:generate`、`npm run build:control-plane-tests`、commit差分checkは通過。専用`awop_test` PostgreSQL Gateは並行`claimDelegation`時に`ANALYSIS_BINDING_REPOSITORY_UNAVAILABLE`で失敗（0/1、skip 0）。受入未達として並行ClaimのDB競合処理を修正する。CLAIMED後の開始再試行は新Bindingこそ作らないが、現TestはState Conflictを期待しており、既存Draftへの再開方法を返す受入条件との整合も再確認する。Runner／Protocolの公開`analysisBindingId`配送と永続冪等性は別依存Ticketで管理する。
- attempt-07はcommit `d58de15` の既存Draft再開Responseと並行ClaimのDBエラー判定修正を確認した。Coordinatorの隔離WorktreeでTest compileと専用`awop_test` Gateを再実行し、並行Claim部分を通過したが、Fixtureが`repositories.base_branch`へ空文字を更新してDBの`repositories_base_branch_nonempty`制約で失敗（0/1、skip 0）。基準Branch未設定はこのSchemaで永続できないため、DB制約を否定系として確認し、新規開始と既存Draft再開の検証を分ける。現在のTest末尾はCLAIMED後にRunnerをOFFLINEへ変えて`issue()`拒否を期待するが、再開経路は既存Draftを返すため、同じFixtureでは開始拒否を検証できない。Gate成功まで受け入れずattempt-08へ修正を返す。
- attempt-08はcommit `044bcc1` のDB Fixture修正を確認した。空BranchはDB CHECKで拒否し、Runner OFFLINEの新規開始拒否とCLAIMED後の既存Draft再開を分けて検証する。Coordinator隔離Worktreeの`npm run build:control-plane-tests`は成功し、専用`awop_test`で登録済みIntegration Gateを実行して1/1 pass、0 fail、0 skipを確認した。C23が所有するControl Planeの相関と委任Port境界は満たす。C25公開Protocol、C26 Runner受領、C27 Control Plane本番Session配送は別Ticketの受入条件として保持する。
