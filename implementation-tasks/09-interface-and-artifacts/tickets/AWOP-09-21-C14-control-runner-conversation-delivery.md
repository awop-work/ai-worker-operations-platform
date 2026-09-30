# AWOP-09-21-C14: Control PlaneからRequester Runnerへの会話配送を本番接続する

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/03-request-contract.md` §6.1、`requirements/12-acceptance-scenarios.md` AC-01／AC-02
- 対応AC：AWOP-09-21のRequest会話・初期Task作成条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C0、AWOP-09-21-C1、AWOP-09-21-C2
- 所有Repository：`awop-control-plane`

## 目的

Control PlaneのRequest会話をRequester本人の認証済みRunnerへ配送し、Runnerの結果を既存C2処理へ戻す本番経路を構成する。

## Write Scope

- `src/control-server/request/request-conversation-contract.ts`
- `src/control-server/request/request-conversation-store-contract.ts`
- `src/control-server/request/request-plan-control.ts`
- `src/control-server/request/request-production-composition.ts`
- `src/control-server/runner-transport/`
- `src/control-server/persistence/`
- `src/app/api/runner/v1/`
- `prisma/schema.prisma`
- `prisma/migrations/`
- `src/auth/server-production-runtime.ts`
- `src/auth/server-runtime-owner.ts`
- `src/instrumentation.ts`
- `tests/integration/awop-09-21-c14/`
- `tests/unit/awop-09-21-c14-conversation-transport.test.ts`
- `tsconfig.control-plane-tests.json`

## 対象

- [x] C0の会話契約を使い、C2が選んだRequester本人のRunnerへCommandを配送し、Runner ResultをC2のRequest／Task永続化へ接続する
- [x] 通常のProduction Compositionから送信・受信境界を構成し、会話操作がoptionalな未設定Senderや旧Request経路へ黙って迂回しないようにする
- [x] Runner待機、Result再送、同一Operationの重複、Session／Restore Generationの切替を安全に扱う

## 対象外

- Runner側のC0 Transport AdapterとCLI Shell接続（C3）
- Web Chatの表示と操作（C4）
- Protocol契約の複製、Protocol公開、依存pin更新

## 受け入れ条件

- [x] Production起動でC2のWeb／CLI両入口からRequester本人の認証済みRunnerへC0 Commandを送り、C0 Resultを受け取れる
- [x] Request質問、Requester承認、承認済み初期Task Planの既存C2処理へ接続し、Request／Taskを一度だけ永続化する
- [x] Project越境、別利用者Runner、無権限、古いSession／Generation、不正・異なる重複Resultを拒否し、部分状態を残さない
- [x] Runnerがオフラインの場合は理由付き待機にし、別利用者のRunnerへ自動転送しない
- [x] Production Composition TestとC0契約に沿うIntegrationで、optionalなTest注入に依存しない送受信・Result永続化を確認する

## 検証

- [x] Production Composition、認証・Project Scope、重複／古いSessionのUnit／Integration Test
- [x] 専用`awop_test`で会話・承認・初期Task作成・再送・Rollbackを確認する（DB GateはCoordinatorが実行）
- [x] Typecheck、Test compile、Lint、`git diff --check`

## Coordinator Review（readiness）

C0、C1、C2はDONEで、C2のProduction Request処理には会話Senderのoptional注入口がある。一方、Concreteな認証済みC0 Command／Result経路と標準Composition接続がなく、C3の実Runner受入を阻んでいるため本Ticketを追加した。Protocolの公開・依存更新はAWOP-09-21親Ticket完了後とする。AWOP-09-22-C1の受入後にControl Planeの共有Scopeを解放し、C14をREADYにしてWorker-1へDispatchした。専用DB GateはCoordinatorが担当する。

## Coordinator Review（attempt 1）

completed Reportを回収した。C0の会話Command／Result Route、Runner認証・Session／Generation照合、本番Compositionへの接続、UnitとProduction Composition Testは追加された。Typecheck、Test build、Lint、Schema／Architecture、差分CheckはWorker報告上成功した。ただしC14 Integration Testは`{} as PrismaClient`とメモリ内Transportを使う1件のみで、専用DBを使うC14ケースは存在しない。Reportの2件skipは別のC2 DB Testであり、C14の実DB Gateを代替しない。

本番Compositionが`createRequestConversationTransport`を既定生成しており、Command、Result、重複判定をProcess内の`Map`で保持する。Process再起動や複数Instance間で送信したCommandをClaim／Result側が見つけられず、再送・一度だけのTask永続化を保証できない。C14の受入条件に従い、認証済みRunnerへのCommand配送とResult照合・重複制御を永続Storeへ接続し、Web／CLI両入口から会話、Requester承認、初期Task作成まで実DBで確認する。Project越境、別利用者、古いSession／Generation、異なる重複Result、オフライン待機、Rollbackも否定系として検証する。必要な永続化PathだけをWrite Scopeへ追加した。他Ticketの未コミット差分は保持し、C14を`IN_PROGRESS`で継続する。

## Coordinator Review（attempt 2）

Command／Resultの永続Store、Production配線、Session／Generation Fence、再送・Rollback処理とC14専用DB Testの差分を回収した。Reportに含まれたC10所有Migration `00000000000055`は原本Reportを保全してC14のchanged_pathsから除外し、C14の新規Store契約をWrite Scopeへ追加して`_collect`した。WorkerのTypecheck／Lint／Build等は成功したが、C14専用DB Testはskipだった。

CoordinatorがNode 24と専用loopback `awop_test`でMigration `00000000000055`／`00000000000056`までReset／適用した。C14 DB Test 2件中、明示Opt-in確認は成功したが、会話・承認・初期Task統合は`resultDelivery`でC0契約違反となった。Claimされた`TASK_CONTRACT_APPROVAL` Commandへ`INITIAL_TASK_PLAN` Result payloadを与えるTest境界で停止し、その後の永続化・再送・Rollbackは未確認。C14を`IN_PROGRESS`のままWorker-1へattempt 3で再Dispatchし、Coordinatorが修正後にDB Gateを再実行する。

## Coordinator Review（attempt 3）

Reportの差分はC14専用DB Testのみで、Claimされた承認Commandに対応するResult payloadへ修正されていることを確認して回収した。Workerの局所Typecheck／Build／Test／Lintは成功。CoordinatorがNode 24と専用loopback `awop_test`でMigration 55／56を適用してDB Gateを再実行したところ、Opt-in確認は成功し、統合CaseはRequester承認と初期Task作成まで進んだ。

続くRollback確認で、同じRequestを承認済み状態にした後に新たな質問を追加しようとして`REQUEST_API_NOT_FOUND`となった。会話可能な状態の別RequestでRollbackを検証する必要がある。主要FlowとRollbackを独立したDB Caseへ分け、再送・Project Scope・Session Fence等の後続Assertionも実DBで確認する。C14は`IN_PROGRESS`のままWorker-1へattempt 4で再Dispatchした。

## Coordinator Review（attempt 4）

主要Flowと承認前Rollbackが独立したDB Caseになったことを確認してReportを回収した。CoordinatorがNode 24と専用loopback `awop_test`でMigration 55／56まで適用し、3件中Opt-inと主要Flowの2件は成功した。主要Flowでは会話・承認・初期Task作成・再送・Scope／Session Fence・待機まで通った。Rollback Caseは先行Caseと同じRunner Session IDを登録してPostgreSQL一意制約`23505`で停止した。TestごとのFixture IDを独立させ、Rollbackと全3件を再実行するため、`IN_PROGRESS`のままattempt 5へ再Dispatchした。

## Coordinator Review（attempt 5）

Reportの差分はC14専用Integration TestのFixture ID生成に限定され、Runner Session IDをCaseごとに一意にした。CoordinatorがNode 24と専用loopback `awop_test`でMigration 55／56を適用し、C14 DB Gateを3/3成功・skip 0で確認した。主要FlowではWeb／CLI会話、承認、初期Task一度だけの作成、Process再生成後の再送、Project／Owner Scope、Session／Generation Fence、オフライン待機を確認し、独立CaseではHandler失敗後のRollbackと再配送成功を確認した。Production Compositionは永続Operation Repositoryを既定使用し、認証済みRunnerのClaim／Result Routeを接続する。WorkerのTypecheck、Test build、対象LintとCoordinatorの差分Checkも成功。C14のACを満たすため受け入れる。実CLI Providerとの往復はC3／C11、Web画面の最終連携は親C4、親Ticket単位のPRはAWOP-09-21に残す。
