# AWOP-09-19-C11-D2: Control Plane Finalizer接続

- 状態：DONE
- 優先度：P1
- 見積もり：5人日
- 対応要件：[04](../../../requirements/04-workflow.md) 7.7、[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親：AWOP-09-19-C11
- 依存：AWOP-09-19-C11-D0-R1、AWOP-09-19-C11-D0-R2、AWOP-09-19-C11-D1、AWOP-09-19-C11-D1-R1、AWOP-09-19-C5、AWOP-04-09、AWOP-04-10
- 所有Repository：`awop-control-plane`

## Dispatch準備

AWOP-09-19-C11-D1、AWOP-09-19-C5、AWOP-04-09、AWOP-04-10を`DONE`として確認した。C11-D2 partialでProduction Session／D1 ingressが未配線と判明したため、Protocol配送契約C11-D0-R1とRunner Production接続C11-D1-R1を正式な先行Ticketへ追加した。`awop-control-plane`の作業先は親Group Branch `coordination/awop-09-19-ui-review-followup`で、別のActive attemptはない。Group Branchには、C11親attempt-02のpartial成果としてFinalizer設定読取、実行Composition、Unit Testが残っている。これらを検査・再利用し、既存の受入済みControl Plane差分を上書き・Resetせず、本TicketのProduction接続と専用DB Integration Testを追加する。D0-R1とD1-R1完了後にD2のProduction Session／D1 integrationをDispatchする。

## Coordinator Review

Attempt-01のblocked Reportを確認して`_collect`した。安全な`local-test-db` sourceが利用不能または不適切と判定され、Codex execは開始されておらず、差分もない。これはTicketの仕様依存ではなく実行環境Profileの失敗なので`_block`は使わない。TicketをIN_PROGRESSへ戻し、`none`環境で実装を継続する。専用Test DBを使うRoute／Composition Integration Testは引き続き必須の受入Gateとする。

Attempt-02のpartial Reportと実差分を確認した。元のWrite Scope内9 Path、Unit Test、型検査、Build、Lint、Architecture Check、`git diff --check`はReportと一致する。一方、`src/auth/server-runtime-owner.ts`は`createAuthServerProviderComposition`へ`finalizerRemote`を渡しておらず、`src`内に別のProduction providerもないため、本番RuntimeではFinalizer RouteがCompositionされない。Integration TestはTest用`JournalRemote`を明示注入しており、Production RuntimeからRunner Protocol／Operation Journalへ至るAdapter接続を証明していない。このため本番接続と結果・再送照合のAcceptance Criteriaは未達である。既存目的を実装できるようWrite ScopeへRuntime Owner／Production RuntimeとRunner Transport adapterを追加し、実経路の接続Testを求める。専用`awop_test` DB Integration Gateは未実行であり、Coordinator環境にも安全な専用DB接続Sourceがないため受入条件として保持する。TicketはIN_PROGRESS。

Attempt-03のpartial Reportを回収し、Production Runtime Owner／Factory経由のoptional Adapter注入とUnit Testを確認した。専用DB Integration GateはWorkerの`localhost:5432`接続失敗で未通過のため、引き続き受入不可。さらにAttempt-03のAdapterを受入済みD0 ProtocolとD1 Runner Transportへ照合した結果、Wire契約が不一致である。D1は`envelope.payload`をD0の直接`RunnerFinalizerCommand`としてParseし、`TASK_EXECUTE`のscope、Task／Execution識別子、必須`executionId`を検証するが、本Adapterは`{protocol, commandKind, command}`で包み、`FINALIZER_<operation>`を設定し、scope recordからTask／Executionを欠落させる。DigestもD1が期待するD0 commandのPayload Digestと同じ契約であることを示していない。応答もD0のCommand-bound Result Parserで検証せずpayloadをそのまま返すため、実RunnerのResultを安全に受け入れる保証がない。Probeは独自形式を受理するため、現在のUnit Testではこの不一致を検出できない。D0/D1 wire契約に一致させ、Execution IDをBrowser入力ではなくServer側の現在Task／Execution状態から束縛し、ResultのCommand identity／targetを検証してから既存Remote Resultへ変換すること。D0 Parserを使ったwire互換Testと再送／safe-stop否定系を追加する。D2はIN_PROGRESSを維持し、専用DB Gateを省略しない。

Attempt-04のpartial Reportを回収し、D0の直接Command／Result Parser、`TASK_EXECUTE` scope、Project／Task／Execution／Restore Generation束縛、Result照合、再送Port、RouteおよびComposition Testを実差分で確認した。受入済みD0/D1 wire契約に対する前回の不一致は解消されている。一方、本番起動の`src/instrumentation.ts`は引数なしで`createProductionAuthServerRuntimeOwner()`を呼び、`finalizerRunnerTransport`はoptionalのため、実際のProduction Runtimeでは`finalizerRemote`が未設定になる。その場合`server-bootstrap.ts`はFinalizer Composition／Routeを作らない。現在のTestはFake Protocol／Operation JournalをFactoryへ注入するだけで、本番Runner SessionからRouteまでの接続を検証していない。さらに、`finalizerExecution`／`createCommand`の利用箇所はComposition生成とTest以外に見つからず、Verifier／Evaluator成功後に自動Commit／Push／Draft PRを起動する本番呼出元がないため、C5のON設定は自動操作を開始しない。実際のRunner Session／Operation Journal境界と本番起動を接続し、既存の検証Snapshot Guardを通る自動起動点を確立して、OFF／各段階ON／前段未完了の否定系をTestするまで受入しない。Worker Reportも専用`awop_test` Integration Gate未実施を記録しているためCoordinatorのDB Gateを維持する。また、Control Planeのlockfileは受入D0 parser exportより前の`@awop/protocol` revisionを固定しており、今回のTypecheckは別途ローカルに存在するAccepted Protocol Artifactsを使って成功している。lockfileの通常解決から同APIを利用できること、または正式な依存Revision更新が必要であることを確認する。TicketはIN_PROGRESS。

Attempt-05のpartial Reportを回収した。Attempt-04で不足した自動Stageの順序制御と、Runner認証／Project Scopeを通すFinalizer API、未構成時に外部書込みを拒否するCompositionが追加された。単体・Focused Testは成功している。一方、`configureProductionFinalizerRunnerTransport`は宣言元以外から呼ばれておらず、`src/instrumentation.ts`の標準Owner起動時にも実Runner Session／D1 Finalizer ingress bindingがない。Runner Repositoryにも`createRunnerFinalizerTransport`を本番Hostから呼ぶ箇所がなく、API／Fake Port Testは実Session接続を証明しない。さらに、Finalizer Automatic endpointは「受入済み検証後にRunnerが呼ぶ」という前提を記載するが、標準Runnerからの本番呼出元がない。これらを既存Session／D1 Operation Journal経路へ実接続し、通常のProduction起動で外部書込みまで到達する境界と、未構成時の拒否をIntegrationで検証する。Control Plane lockfileは依然としてD0 Parser API以前のProtocol revisionであり、Attempt-05もローカルGenerated ArtifactでのみTypecheckしている。最後に専用`awop_test` DB Gateが未実行で、`npm run check`も既存とされたTest失敗で通っていない。実接続、通常依存解決、専用DB Gateを確認するまでD2はIN_PROGRESS。

Attempt-06のpartial Reportと差分を確認した。C11 Integration Testをcompiled-test対象とし、Product Database Gateへ必須登録する変更が追加されたため、Write Scopeに該当するtsconfigとCI actionを含めた。型検査、Build、Lint、Architecture Check、Unit Testは成功報告だが、専用`awop_test` Integration Gateは未実施である。標準Production起動へのRunner Session／D1 ingress接続がなく、Control Plane lockfileもD0 Parser APIを含まない依存Revisionのままで、通常の依存解決による検証が未達。これらは受入条件に直結するためD2はIN_PROGRESSのまま。Runner本番接続・Protocol依存の解消と、専用DB Gateの実行後に再審査する。

回収後にCoordinatorが専用一時PostgreSQLの`awop_test`へmigrationを適用し、Attempt-06のcompiled C11 Integration Testを`RUN_DATABASE_INTEGRATION=1`で実行した。1件PASSし、このSnapshotのDB Gateは通過した。既存の`awop-local-postgres`には接続していない。標準Production Runner Session／D1接続と、Accepted D0 APIを使うlockfile解決は引き続き未確認のため、D2はIN_PROGRESS。

統合経路を確認したところ、Control PlaneのSession Connectは接続Recordを保存するがFinalizer command配送APIはなく、RunnerのProduction Task ingress／installed hostもC11 D1 Transportを呼び出していない。ProtocolにはCommand／Result契約はあるがclaim／delivery契約がない。これらを各Repositoryの境界内で実装できるよう、C11-D0-R1とC11-D1-R1を後続Ticketとして追加した。D2は両Ticketの受入後にControl Plane側Queue／API／Production Ownerを統合するまでIN_PROGRESSを維持する。

## 目的

C5のProject設定を本番Finalizerの自動実行判断へ接続し、自動・手動操作を共通の安全境界でLocal Runnerへ送る。

## Write Scope

- `src/control-server/workflow/finalizer/`
- `src/control-server/runner-transport/`（Runner Finalizer Protocol／Operation Journal adapterに必要なPath）
- `src/control-server/workflow/verification-snapshot/verification-snapshot-finalizer-guard.ts`（自動起動前のSnapshot Guard接続）
- `src/app/api/runner/v1/finalizer/`（Runner Finalizer command／result transport routeが必要な場合）
- `src/auth/server-bootstrap.ts`
- `src/auth/server-runtime-owner.ts`
- `src/auth/server-production-runtime.ts`
- `src/instrumentation.ts`（Production Finalizer Runner ingressのOwner登録）
- `src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/`
- `src/control-server/persistence/runner-finalizer-command-queue.ts`
- `prisma/schema.prisma`
- `prisma/models/runner-finalizer-command.prisma`
- `prisma/migrations/00000000000049_awop_09_19_c11_finalizer_command_queue/migration.sql`
- `.github/actions/run-product-database-gates/action.yml`（C11 Finalizer Integration Gate登録）
- `tsconfig.control-plane-tests.json`（C11 Integration Testのcompiled-test登録）
- `package.json`（受入済みD0 Protocol APIの固定Revisionを使う必要がある場合）
- `package-lock.json`（受入済みD0 Protocol APIの固定Revisionを使う必要がある場合）
- `tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts`
- `tests/integration/awop-09-19-c11-finalizer-settings-execution.test.ts`

## 対象

- [x] VerifierとEvaluatorが成功した後、Commit・Push・Draft PRの各段階でC5の正本を個別に読み、ONの場合だけ自動Commandを作る
- [x] Task担当者の手動Commandを認証・認可し、自動操作と同じ検証Snapshot、Operation ID、Audit、安全停止へ通す
- [x] 自動と手動の両方を標準Production Runner Session経由でD0 Runner Finalizer Protocol／D1 Operation Journal境界へ接続し、Command-bound Resultと永続再送を照合する
- [x] 自動StageはControl Planeが受け入れたVerifier／Evaluator結果と現在のVerification Snapshotから開始し、未信頼のRunner入力だけで合格を宣言しない
- [x] 後段のみONでも未完了の前段を補完・迂回せず、設定読取失敗、Project／Task不一致、古いSnapshotを外部書込み前に拒否する
- [x] C11-D0-R1の配送契約でRunner Session／Restore Generationを検証し、Finalizer command claimとResult deliveryを永続化して重複・再接続を冪等に扱う
- [x] 新しいRouteが必要な場合はこのTicketのTask専用Routeだけを追加し、無関係な汎用APIを作らない

## 対象外

- Project設定保存API・Toggle、RunnerのGit実装、Task画面、Force Push、自動Merge
- Testからの外部Git／GitHub書込み

## 受け入れ条件

- [x] 通常Project初期OFF、Demo Project初期ON、保存後の三設定が本番の自動実行判断へ反映される
- [x] OFFでは自動操作を開始せず、権限を持つTask担当者の手動操作は同じ安全検査を通る
- [x] 設定障害、権限不足、前段未完了、再送、Project越境、古いSnapshotの否定系をTestし、Runnerへ不正Commandを送らない
- [x] 標準Production Owner起動でRunner Session／D1 ingressが実配線され、未構成時はすべてのRunner外部書込みをfail-closedする
- [x] accepted Verifier／Evaluator結果だけがAutomatic Finalizerを開始し、Runner claim／Result Deliveryの実経路が専用DB Integration Testで通る

## 検証

- [x] lockfileから解決されるAccepted Protocol APIでTypecheckし、専用Test DBを使うRunner Session／Queue／Route／Composition Integration Test、否定系、Lint、`git diff --check`を通す

Attempt-07 Dispatch準備（2026-09-25）：C11-D1-R1はAttempt-02をCoordinatorが受け入れ`DONE`になった。Attempt-06の専用`awop_test` DB GateはPASS済みだが、その後のD2差分に対する最終DB Gateは未実施なので、変更後に再実行する。ProtocolのGit依存Pinは引き続きAccepted D0 APIより古く、外部Pushなしで通常のclean installにより検証できるRevisionはない。既存のRunner／Protocol Group Branch差分を保持し、Control Plane側の実配線を進めた上で、依存RevisionとGateの残条件を再審査する。

## Coordinator Review

- attempt-07 Reportを確認した。専用DB Gateは未実施で、C11 Unit Test 20/20とTypecheck／Lint／Build／Architecture Checkは成功、regular suiteは1277 pass・107 skip・既存AWOP-03-06の1 failureと報告されている。CoordinatorがReport記載のtracked C11-D2 pathsに`git diff --check`を実行して成功した。
- ReportのMigration／Model PathがWrite Scope外と判定されたため、Write Scope内の複数Pathを一つの箇条書きに併記していたことを確認した。ToolingのScope parserが各行の最初のPathだけを読むため、Schema／Model／Migrationを別々の箇条書きへ整理してからcollectした。変更許可範囲はD2のQueue永続化に必要な3 Pathのまま。
- C11-D2のQueue、Runner Claim／Delivery Route、Production Owner接続、自動Trigger guardの差分はTicketの範囲内。一方、accepted Verifier／Evaluator結果を起点に本番でAutomatic Triggerを呼ぶCallerは特定できず、Reportも未接続を示す。非同期Commitが`WAITING`で返った後、Result DeliveryからPush／Draft PRへ再開するdurable continuationもない。いずれも明示済みACの未達。
- Reportはlockfileから解決される`@awop/protocol`に受入済みC11-D0-R1のClaim／Delivery Parserがないと報告した。現行lockfile pinが`8f19a52`であることを確認したが、別のローカルArtifactでのTypecheckをclean installの証拠とは扱わない。専用DB Gateもattempt-06とは異なるattempt-07 Snapshotへ再実行が必要。
- C11-D2はIN_PROGRESSを維持する。Automatic Triggerのproduction caller、Result Delivery後の永続段階再開、通常Dependency上のProtocol契約、attempt-07 Snapshotの専用DB Gateを確認するまで受け入れない。残作業が既存Write Scope外に及ぶ場合は、PathとRepositoryを明示してCoordinatorへ返す。
- attempt-08はCodex execがexit 1でstructured resultを返す前に終了したため、`exec_error`として回収した。Reportの`changed_paths`は空で、attempt内に実装成果Artifactもない。共有Control Plane作業ツリーの既存差分は他Ticket分を含むため保持し、C11-D2に新しい差分があるとは扱わない。部分成果・実行事故は同じTicketで再試行する規約に従い、`_request-changes`でIN_PROGRESSへ戻した。未達AC（accepted Verifier／Evaluator起点のProduction Trigger、WAITING Delivery後の永続Continuation、通常lockfile解決のAccepted Protocol API、最終Snapshotの専用DB Gate）を維持したまま再Dispatchする。
- attempt-09を回収した。Worker Reportの対象PathはC11-D2のControl Plane Scope内で、Accepted Verification結果を起点にしたProduction TriggerとWAITING Delivery後の永続Continuation／再開処理を追加したと報告し、C11 Unit 22件、Typecheck、Lint、DB生成／検証、Build相当の`npm run check`（1283 pass、107 skip、既知のAWOP-03-06 1 failure）、`git diff --check`は成功と記録している。最終専用`awop_test` Gateは未実施で、受入条件未達のためpartialのまま受け入れない。
- Protocol依存も未解決。Worker Reportはlockfileが旧Revisionを参照し、Accepted D0-R1のClaim／Delivery Parserが通常解決のPublic APIにないと記録した。ローカル`../awop-protocol`のmain／Group Branchは同一の`d4ba57f`を指し、受入済みClaim／Delivery Parserを持つcommitが見当たらない。C11-D2が要求するGitHub固定Revisionが既に存在するかを確認するには、`awop-work/awop-protocol`への外部読取許可が必要。許可前の接続・変更は行わず、`awop_test` Gateも含めてTicketはIN_PROGRESSで保留する。
- 利用者からGitHub `awop-work/awop-protocol`の読み取り許可を得て、Branch、Tag、関連File History、Public APIを確認した。Branchは`main`（`d4ba57f64e0d057e99c746a0b7748aa3050a6fb6`）と`coordination/awop-12-05`（`29732f6cb14d19478b0466d9403f5574a91f72ff`）だけで、Tagはなく、D0-R1 Claim／Delivery Parserを含むCommitはなかった。`main`のPublic Exportは既存`runner-protocol-contract`を公開するが、Claim／Delivery Parserは含まない。受入済みD0-R1契約をCanonical Protocol Sourceへ永続化するFollow-up `AWOP-09-19-C11-D0-R2`を作成した。D0-R2完了後にD2のlockfile pinを更新し、clean installと専用DB Gateを再検証する。GitHubへの変更は別途許可が必要。
- D0-R2 attempt-01を回収し、受入条件と局所Validationを確認してDONEとして受け入れた。Commit `5f52fe44ff3128d8e7bd670fb17ecc849ab28ce1`はローカルProtocol Group Branchにあり、GitHubで読み取り確認したRemote Branch／Tagには存在しない。C11-D2のlockfileは旧Protocol Revision `8f19a52`を固定しているため、clean installで受入済みParserを使う検証と最終専用`awop_test` Gateが残る。GitHubの既存許可は読み取りのみでPushを含まないため、外部変更を行わず`_block`した。再開に必要な操作は、利用者が許可した場合に限り、このCommitを`awop-work/awop-protocol`の新規Branch `coordination/awop-09-19-ui-review-followup`へPushすること。許可後にlockfileを更新し、clean installと専用DB Gateを通してD2を再審査する。
- 利用者の許可後、上記Commitのみを新規Remote Branch `coordination/awop-09-19-ui-review-followup`へforceなしでPushし、Remote Refが同じSHAを指すことを確認した。D0-R2の完了によりD2依存が解消したため`_ready`後、残るlockfile更新／clean install／専用DB Gateを依頼するattempt-10をWorker-1へ`none control-plane`でDispatchした。D2はIN_PROGRESS。
- attempt-10 blocked Reportを確認して`_collect`した。ReportはGitHub接続不能と「Push未許可」を理由に変更なしとしたが、attempt Dispatch前にCoordinatorが指定SHAをRemote BranchへPushし、Remote Refが一致することを確認済みだったため、この権限前提は古い。Worker HostからのGitHub接続不能は記録しつつ、Ticketを`_block`せず`_request-changes`で継続し、Remote Branch／SHAを明示してattempt-11を再Dispatchした。Clean installと専用DB Gateは未達のまま。
- attempt-11 partial Reportを回収した。Reportは`package.json`と`package-lock.json`のProtocol pin更新、C11 Unit Test 24/24、Typecheck／Lint／DB validate／generate／compiled-test build、`git diff --check`成功を報告した。一方、clean installはWorker HostのGitHub DNS不通とNode v22／npm 10（Repository要求のNode 24.14以上／npm 11.9以上に不足）で失敗し、専用`awop_test` GateはPostgreSQL P1001により3件すべて失敗した。したがって必須検証は未達で受入不可。Write Scope parserが`package-lock.json`を認識できなかったため、`package.json`と`package-lock.json`の許可Pathを別箇条書きに分けてからcollectした。Coordinator環境のNode 24.18／npm 11.16を使い、WorkerのD2 Scope差分をCommitで報告後にclean installと専用DB Gateを検証する。
- attempt-15 Reportはaccepted C5の未参照commit objectを作成したがGroup Branch ref／worktree indexを更新していなかった。`changed_paths`にD2 Write Scope外のC5 pathsが列挙されて`_collect`が拒否したため、利用者承認後に元Reportを保全し、実際のD2 worktree差分がないことを記録してcollectした。attempt-16のQueue fixtureで`requests.status='ACCEPTED'`がDB制約に違反し、attempt-17で`APPROVED`へ修正した。
- attempt-18 Reportを回収し、D2 QueueのClaim／Result DeliveryでPrisma `updateMany`へ複合unique selectorを渡していた不具合を特定した。Worker Reportは両selectorをscalarの`projectId`／`commandId`へ変更し、claimability、status、Runner／Session、Restore Generation、result-null、version guardsを保持したと記録している。Integration fixtureのRequest status／Task kindもMigration許容値へ修正した。
- Coordinatorはclean install済みlockfile snapshot上で、Reportが示した2-path差分を一時受入worktreeに再現してレビュー・検証した。Prisma `db:generate`／`db:validate`、production TypeScript、C11専用compile／import rewrite、C11 Unit Test 22/22、変更PathのLintと`git diff --check`、専用`awop_test` Integration Gate 3/3が成功した。通常の全control-plane test compileは既受入C5 Unit Testの`TS7006`（`input`のimplicit any）で失敗するが、D2対象外でありC11専用compileは通過している。
- attempt-19 completed Reportを回収後、Group Branch HEAD `fad97e5`に対象修正がなかったため受入を保留し、2-path差分の実体化を依頼した。attempt-20ではCommit `7ce8b8cd91703e089802a31cbfc4ac889ffd5f00`が作成され、Prisma `updateMany`のscalar selector 2か所とDB許容fixture値`APPROVED`／`IMPLEMENT`の差分がTicket Scopeの2 Pathに限定されることを確認した。production TypeScript、DB validate／generate、C11 compile／import rewrite、Unit 22/22、focused lint、`git diff --check`は成功。専用`awop_test` Integration 3/3は直前に同一2-path diffでCoordinatorが実行済み。さらにGroup Branch履歴を確認すると、D2 commitのparentは`fad97e5`であり、依存先として受入済みのC5 materialization commit `cc99c44533090a9b6c92df918bd3935155bccae0`（同じ`fad97e5`をparentとする）が祖先にない。依存実装を欠いたGroup BranchのままD2を受け入れず、受入済みC5 commitを先行させた上でD2 commitを継続するよう変更依頼する。Push・Mergeは行わない。既受入C5 Testの全compiled-test buildにある`TS7006`はD2対象外の既存問題として記録し、C11専用compileは通過済み。
- attempt-21では受入済みC5 commit `cc99c44533090a9b6c92df918bd3935155bccae0`の上へD2 patchを載せ直した。Group Branch HEADは`ddb0bb9cc8c73822f1ae8a78d1728ecec9f1c287`、親は`cc99c445`。Branch commit diffをCoordinatorが確認し、attempt-20 D2 patchとpatch-idが一致すること、2-pathのみ、scalar selectorとclaim／delivery guard維持、`APPROVED`／`IMPLEMENT` fixtureを確認した。D2対象TypeScript、C11 compile／import rewrite、Unit 22/22、focused lint、`git diff --check`成功。Coordinatorが同一のC5+D2 treeで専用`awop_test` Integration 3/3を実行済み。Worker報告の安全退避stashは残置し、共有Worktreeの無関係な差分を削除・上書きしていない。C5の全compiled-test buildに残る`TS7006`はD2対象外。D2のScope、AC、専用DB Gate Evidenceを確認して受け入れる。
