# AWOP-09-21-C8: 手動Integration Confirmationを認可・保存・DONE判定に接続する

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/04-workflow.md`（04-workflow、12-acceptance-scenarios AC-17、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C7
- 所有Repository：`awop-control-plane`

## 目的

手動Integration Confirmationを認可・保存・DONE判定に接続する。

## Write Scope

- `src/control-server/workflow/integration-confirmation-contract.ts`
- `src/control-server/workflow/integration-confirmation-web-operation.ts`
- `src/control-server/workflow/integration-confirmation-production-composition.ts`
- `src/control-server/runner-transport/task-transport.ts`
- `src/control-server/runner-transport/runner-authentication.ts`
- `src/app/api/runner/v1/messages/route.ts`
- `src/auth/server-bootstrap.ts`
- `src/app/api/projects/[projectId]/tasks/[taskId]/integration-confirmation/`
- `src/control-server/persistence/`
- `tests/`

## 対象

- [x] Task AssigneeからRepository＋PR番号／Commit SHAを受け、Runner照合結果をIntegration Evidenceとして保存する
- [x] 指定・再取得・追加Evidence・取消しの既存状態遷移とDONE条件を整合させる

## 対象外

- Web入力UI、候補自動探索

## 受け入れ条件

- [x] 権限外、Project外、古いVersion、Runner未照合または不一致の指定ではWAITINGからDONEへ進まない
- [x] 再送・競争でもEvidenceを重複確定しない
- [x] 一致したRemote統合だけをDONE条件へ渡す

## 検証

- [x] 認可・永続化・状態遷移のIntegration／DB Gate
- [x] 重複・古い結果・越境の否定系

## 実装メモ

所有Repositoryは`awop-control-plane`。正式Ticketの受入済み仕様を正本とし、該当Repositoryの既存PRとmainの競合状態、Group Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。

## 並行実行Scope

依存C7とControl PlaneのC1はDONE。C8はControl Plane、派生Ticket C8-D1はRunnerを所有し、Write Scopeは分離して並行実行できる。C8の専用DB GateはCoordinator環境の専用`awop_test`で受入前に実施する。

## Coordinator Review（attempt 1）

Reportを回収した。Runner結果の検査とTransaction内Evidence保存のPortおよびUnit Testが追加されたが、Portは本番の認証済みRunner結果Ingressへ接続されておらず、既存のIntegration Confirmation Web APIも手動指定のRepository＋PR番号／Commit SHAを受け付けない。これでは対象と受け入れ条件の状態遷移・DONE再検査へ到達しない。既存Task Transportの認証・Session・Task／Execution Scopeを再利用して結果を接続し、Web APIではTask Assigneeの認可とVersionを確認して手動指定・再取得・取消しを既存状態へ渡す。無検証のPayloadをEvidenceに昇格させない。必要な本番接続PathをWrite Scopeへ追加した。既存Wire契約で安全に表せない場合はProtocol／Runner側の必要な契約を具体的にReportへ返し、独自の無検証形式を増やさない。専用DBで認可・永続化・状態遷移・再送／競争・古い結果・越境の否定系を実行できるTestを追加する。Ticketは`IN_PROGRESS`を維持する。

## Coordinator Review（attempt 2）

completed Reportを回収したが、受入は保留する。手動指定Web API、Outbox発行、認証済みTask Result Ingress、Evidence保存の接続差分を確認した。`integration-confirmation-web-operation.ts`の変更は手動指定の状態・Version検査に必要なためWrite Scopeへ追加した。一方、追加Testはモックを使うUnitのみで、Ticket必須の専用DB／認可／状態遷移／重複／競争／古い結果／Project越境Gateは未実施である。Workerは実Prismaを用いたIntegration Testを追加し、Web API→Outbox、認証済みRunner結果→Evidence、WAITING維持またはDONE再検査までの成功・否定系を検証できるようにする。`recordRunnerResult`の後段にある既存Result保存は`status`を要求するため、C7の`outcome`だけを渡しても失敗しないWire Payload形と失敗時の再送整合を明示してTestする。Controllerの実装済み範囲とRunner側の未接続範囲をReportで区別する。現行Runnerに`INTEGRATION_CONFIRMATION` CommandのConsumerは見当たらないため、Runner接続は別の正式Ticketへ分離する。Ticketは`IN_PROGRESS`を維持する。

## Coordinator Review（attempt 3）

partial Reportを回収した。実Prismaの専用DB Testが追加され、通常のBuild・型検査・Lint・非DB TestはWorker報告で成功した。Coordinatorがローカル専用`awop_test`をReset・Migration後、コンパイル済み`awop-09-21-c8/control-manual-integration.test.js`を`RUN_DATABASE_INTEGRATION=1`で実行したところ、手動指定・Outbox発行・WAITING非保存の後、最初のCONFIRMED Evidence保存で`INTEGRATION_CONFIRMATION_EVIDENCE_REPOSITORY_PERSISTENCE`となり失敗した（1件中0件成功）。`lockEvidenceIdentity`が`SELECT pg_advisory_xact_lock(...)`を`$executeRaw`へ渡している箇所を含め、実際のDB例外原因を確認して修正すること。例外を握り潰してGateを通さず、重複・競争・古い結果・越境まで専用DB Testを完走させる。Runner側Command Consumerは別Ticket C8-D1の対象。C8は`IN_PROGRESS`を維持する。

## Coordinator Review（attempt 4）

partial Reportを回収した。`lockEvidenceIdentity`の呼び出しは`$queryRaw`へ修正され、Worker報告の通常検証は成功した。Worker環境ではPostgreSQLを利用できなかったとのことだが、Coordinator環境では専用`awop_test`が起動している。Coordinatorがコンパイル済みC8専用DB Testを`RUN_DATABASE_INTEGRATION=1`で再実行した結果、前回と同じ最初のCONFIRMED Evidence保存で`INTEGRATION_CONFIRMATION_EVIDENCE_REPOSITORY_PERSISTENCE`となり、1件中0件成功した。`lockEvidenceIdentity`の`lockKey`はNUL文字（`\u0000`）を含むため、PostgreSQLのtext引数として渡せるかを含め、握り潰された元のDB例外を特定すること。専用DB TestがCONFIRMED保存と重複・競争・古い結果・越境まで通るまで受入しない。C8は`IN_PROGRESS`を維持する。

## Coordinator Review（attempt 5）

partial Reportを回収した。advisory-lockキーをNUL区切りからJSON配列へ変更し、Unit Testも追加された。Coordinatorが最新コンパイル済みC8専用DB Testを専用`awop_test`で再実行したが、CONFIRMED保存で依然`INTEGRATION_CONFIRMATION_EVIDENCE_REPOSITORY_PERSISTENCE`となった。さらに同じPrisma Client・専用DBでlock SQLを単体実行し、`pg_advisory_xact_lock`が`void`列を返しPrismaがdeserializeできないという原因を確認した。Prismaが読める戻り値を返しつつTransaction lockを取得するSQLへ修正し、専用DB Gateを最後まで成功させること。C8は`IN_PROGRESS`を維持する。

## Coordinator Review（attempt 6）

partial Reportを回収した。advisory lockをCTE内で取得してboolean列を返す修正を確認し、CoordinatorがControl Plane test build後に専用`awop_test`でC8 DB Gateを再実行した結果、手動指定・Outbox発行・WAITING非保存・CONFIRMED Evidence保存・重複／並行再送・Task維持・Project越境・Runner Binding失効・古いGenerationの一連のTestが成功した（1件、0失敗）。ただし、今回の実Prisma Testは`recordRunnerResult` Repositoryを直接呼び出し、`createPrismaTaskTransport`の認証済みResult ingressが`INTEGRATION_CONFIRMATION`を識別して同Repositoryへ渡す分岐は実行していない。前回Reviewで要求した本番Ingress接続の確認が残る。既存のTask Transportを通るResult ingressの実行Testを追加し、正規の認証済み・Project／Task／Execution／Command scope内のRunner ResultだけがEvidenceへ到達し、範囲外または不正ResultはEvidence化されないことを確認する。DB Gateが通った証跡は保持し、追加TestをWorker環境で実行できない場合は具体的理由をReportへ記録する。Ticketは`IN_PROGRESS`を維持する。

## Coordinator Review（attempt 7）

partial Reportを回収した。認証済みRunnerのTask Transport Result ingressを使うTestが追加されたが、Coordinatorの専用DB Gateで最初の正規Result ingressが`TASK_TRANSPORT_INGRESS_REJECTED`となり失敗した（1件中0件成功）。本番Ingressが内部例外を汎用拒否へ変換するため拒否元の段階は未特定であり、外部Blockerではない。追加TestはIngress呼出し後にEvidenceの即時保存を確認する前に同じResultをRepositoryへ直接登録しているため、Ingressが保存できなかった場合に検証の穴を隠し得る。Workerは内部拒否原因を特定して修正し、成功Ingressの直後にIntegration Evidenceと通常Task Result双方の保存を確認する。同じ認証済みResultの再送もIngress経由で冪等となること、Project越境・不正ResultがEvidenceを増やさないこと、WAITING非保存、重複／競争、古いGeneration、Runner Binding失効の否定系を専用DB Gateで確認する。Worker報告のBuild・型検査・Lint・Unit Testは成功したが、このDB Gateは未合格。C8を`IN_PROGRESS`のまま同じTicketで継続する。

## Coordinator Review（attempt 8）

partial Reportを回収し、Coordinator環境の専用`awop_test`でC8 DB Gateを再実行した。通常Node 22の初回起動はTypeScript拡張子解決で失敗したため、Repository指定のNode 24.18.0で同じコンパイル済みTestを実行し、1件成功・0失敗・skip 0を確認した。GateはTask CommandのOutbox発行と正規claim後、認証済みRunner PrincipalによるTask Transport Result ingressを通し、Ingress直後にIntegration Evidenceと通常Operation Resultの各1件保存を確認する。同一ResultのIngress再送、Evidence重複・並行登録の抑止、WAITING非保存、Project越境・不正Resultの拒否、Runner Binding失効、古いGenerationを確認し、TaskをWAITINGのまま保つことも検証した。Worker報告の型検査・Lint・コンパイル・6 Unit Test・差分Checkも成功している。実DB Gateを含む受入条件はCoordinator確認済みだが、Worker Reportは`partial`のため受入操作はまだ行わず、同じSnapshotの確認と完了Reportを得る再ディスパッチまでTicketを`IN_PROGRESS`に保つ。

## Coordinator Review（attempt 9）

blocked Reportを回収した。Worker Hostの`local-test-db`環境Profileが「unavailable or unsafe」としてCodex exec開始前に拒否し、実差分・Validationはなく、WorkerはIDLE。これはTicketの前提条件が欠けた状態ではなく、実行環境の起動失敗であるため`BLOCKED`にはせず`IN_PROGRESS`を維持する。attempt 8の変更SnapshotではCoordinatorがNode 24.18.0とloopback専用`awop_test`でC8 DB Gate 1/1を既に通している。同じDB GateをWorkerへ再依頼せず、同じControl Plane差分の確認と非DB Validationだけを`none` Profileで再ディスパッチする。Workerへ本番／外部DB接続を行わせず、CoordinatorのDB Gate証跡を再利用する。

## Coordinator Review（attempt 10）

completed Reportを回収した。attempt 9で拒否された実行Profileを使わず、実装Snapshotはattempt 8から不変であることを変更PathとWorktreeで確認した。Control Plane差分10ファイルは宣言済みWrite Scope内で、CoordinatorのNode 24.18.0／loopback専用`awop_test`によるDB Gate（1件成功、0失敗、skip 0）を再利用した。WorkerはLint 0 error、型検査、Production Build、通常Test 1,385成功・0失敗・120件skip、Architecture Check、File Size Check（0 failure・既存警告3件）、`git diff --check`を報告し、skipを成功に含めていない。認可済みTask Transport ingress直後のEvidenceと通常Result永続化、再送・競争・越境・不正Result・古いGeneration・Runner Binding失効をDB Gateで確認済み。差分、受入条件、ValidationがそろったためC8を`DONE`へ受け入れる。
