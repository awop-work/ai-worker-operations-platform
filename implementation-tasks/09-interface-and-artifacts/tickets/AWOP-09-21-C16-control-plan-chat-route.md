# AWOP-09-21-C16: 承認済み依頼の計画読取と見直し相談を接続する

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/03-request-contract.md` Task Plan相談、`requirements/09-interface-and-artifacts.md` Web Chat
- 対応AC：AWOP-09-21-C4の計画表示・相談のControl Plane経路
- 親：AWOP-09-21-C4
- 依存：AWOP-09-21-C2、AWOP-09-21-C3、AWOP-09-21-C14
- 所有Repository：`awop-control-plane`

## 目的

承認済みRequestのTask PlanをWebが読めるようにし、計画Roleを持つ参加者の自由文の相談をRequester Runner上のSupervisorへ安全に配送する。

## Write Scope

- `src/app/api/projects/[projectId]/requests/[requestId]/plan/`
- `src/app/api/projects/[projectId]/requests/[requestId]/plan/review/`
- `src/control-server/request/`
- `src/control-server/persistence/task-plan-repository-contract.ts`
- `src/control-server/persistence/task-plan-repository-input.ts`
- `src/control-server/persistence/task-plan-repository-storage.ts`
- `src/control-server/persistence/task-plan-repository.ts`
- `src/auth/server-production-runtime.ts`
- `src/auth/server-runtime-owner.ts`
- `src/instrumentation.ts`
- `tests/unit/awop-09-21-c16-plan-route.test.ts`
- `tests/integration/awop-09-21-c16/`
- `tsconfig.control-plane-tests.json`

## 対象

- [x] Project／RequestにScopedな計画読取GETを追加し、Webの`TaskPlanView`で必要な計画・Task・版・状態と相談可否を返す。計画未作成と取得失敗を区別する
- [x] 計画Role・Active参加・承認済みContract・Plan版を確認した相談POSTを追加し、Protocolの`PLAN_REVISION_REQUEST`をC14の認証済みConversation配送でRequester Runnerへ渡す
- [x] Supervisorから戻る構造化Proposalは既存`reviewTaskPlan`／C14 Result経路で処理し、自由文を直接Plan変更として保存しない。再承認が必要な変更は既存の再承認Flowへ返す

## 対象外

- Web画面、AI CLI固有Adapter、Project単位Provider許可、外部サービス接続、子TicketのPR

## 受け入れ条件

- [x] Webが同一Projectの承認済みRequestの計画とTaskを取得でき、未作成・Runner待機・再承認待ちを区別できる
- [x] 計画RoleのないMember、Viewer、未参加者、別Projectの参加者、古いPlan版は相談・読取の権限に応じて拒否され、情報を漏らさない
- [x] 重複相談・Runner再接続で計画操作を二重作成せず、認証拒否・オフライン・DB失敗は安全に扱う
- [x] 既存Request会話／承認APIと追加Role APIの契約を壊さない

## 検証

- [x] 計画読取、相談配送、Result反映、拒否・重複・古い版を対象Testで確認する
- [x] 専用`awop_test`で認可・Project Scope・永続化・再送を確認する（DB GateはCoordinatorが実行）
- [x] Typecheck、Lint、対象Build、`git diff --check`

## 実装メモ

C2の`reviewTaskPlan`はSupervisorの構造化Proposalを受ける内部境界であり、Webの自由文を直接POSTしてはならない。C0 Protocolには`PLAN_REVISION_REQUEST`があり、C14は認証済みConversationのCommand／Result配送と永続Operation Storeを提供する。Webの既存`RequestContractApprovalApi`には`getTaskPlan`／`reviewTaskPlan`の任意Portと`TaskPlanView` Parserがあるが、標準Browser APIはまだ実装していない。Workerは既存契約を照合し、必要なHTTP応答形をReportに明記する。新しいProtocol契約や他Repository変更が必要になった場合は`partial`で理由を返し、無断でScopeを広げない。

## Coordinator Review（readiness）

C2／C3／C14はDONE。C15の追加Role読取もDONEであり、C16のControl Plane Scopeと実行中C11のRunner Scopeは重ならない。現行Request GETはTask Planを返さず、Conversation POSTは`QUESTION`／`ANSWER`のみで、計画相談の自由文を受ける本番HTTP経路がない。C4親の受入にはこの前提が必要。WorkerはControl Planeの未Commit済み他Ticket差分を保持し、C16の変更を識別可能に報告する。外部サービス接続は不要。

## Coordinator Review（attempt-02）

Workerは計画GET／相談POSTとRepository読取を実装し、Unit 5件、型検査、Lintを通した。報告時のIntegration 2件はDB Gateなしでskip。Coordinatorが専用`awop_test`で実行すると1件成功・1件失敗し、計画Fixtureの`TaskPlanRepository.create`が`goal`入力エラーで停止した。計画読取・相談配送の実DB受入条件は未確認のためIN_PROGRESSを維持し、同じTicketへ修正を返した。Write Scopeのワイルドカード表記は報告済みの正確なPathへ修正した。

## Coordinator Review（attempt-03）

`local-test-db` Host Profileの検査でCodex exec開始前に停止し、新しい実装差分はない。これはTicketの外部Blockerではなく実行Profileの問題であるため、専用DB GateはCoordinatorが所有し、Workerは`none` Profileで同じ修正を継続する。

## Coordinator Review（attempt-04）

FixtureへPlanの`goal`／`constraints`／`nonGoals`を追加した。型検査、対象Unit、Lintは成功。Coordinatorの専用`awop_test`再実行ではTask側の`constraints`／`nonGoals`が承認済みContract外として拒否され、Integrationは1件成功・1件失敗。Contract、Plan、Task、Context ReaderのFixture全体を一括照合する修正を同じTicketで継続する。

## Coordinator Review（attempt-06）

Runner Session bindingをOperation保存へ渡す修正とFixtureを回収した。CoordinatorがNode 24・専用`awop_test`でDB Gateを実行し、GET 200、相談POST 200、同一キー再送、Command 1件、旧版409を含む2/2件・skip 0を確認した。Unitは6/6、型検査・Lintも成功。残るTicket固有の専用DB Gateは、計画読取／相談のViewer・非参加者拒否と別Project越境時に、Plan／Operationを読取・作成しない否定系である。これらを一つの追補Testで確認してから受け入れる。全Runtime E2Eは親AWOP-09-21の最終Gateへ残す。

## Coordinator Review（attempt-07）

Viewer・非参加者・別Project越境をPlan読取前に拒否する差分と否定系を確認した。WorkerのUnit 7/7、型検査・Lint・Test Buildが成功。CoordinatorのNode 24・専用`awop_test` DB Gateは計画読取／相談／再送／旧版拒否と追加認可・越境を3/3件、skip 0で確認し、Plan／Operationの漏洩・二重作成がない。`git diff --check`も成功。C16固有の受入条件を満たし、全Runtime E2Eは親AWOP-09-21最終Gateに残す。
