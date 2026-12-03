# AWOP-09-04-C0-I1: Requester向け承認前Contract Version Read Projection

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（C0の既存UI実装と重複計上しない）
- 種別：C0 Integration Follow-up
- 対応要件：`requirements/03-request-contract.md` 6.3、6.5、`requirements/09-interface-and-artifacts.md` 14.1、15.2
- 対応AC：AC-01、AC-19、AC-22
- 親チケット：AWOP-09-04-C0
- 関連親チケット：AWOP-09-04
- 依存：AWOP-03-03-D1、AWOP-03-04-D1、AWOP-03-05-D0、AWOP-03-05-D1、AWOP-09-01（すべてDONE）
- 所有Repository：`awop-control-plane`

## 目的

既存のRequester向けRequest詳細GETへ、承認前の最新Contract Versionを同じProject／Requester境界で安全に投影し、AWOP-09-04-C0のWeb画面がServerのContractを表示してApprovalへ進める状態にする。

## Write Scope

- `src/app/api/projects/[projectId]/requests/[requestId]/route.ts`（既存Request詳細GETへのContract Version接続だけ）
- `src/app/api/projects/[projectId]/requests/route.ts`（既存Request Routeから安全なContract Version serializerを再公開する1行の接続だけ）
- `src/app/api/projects/[projectId]/requests/route-serialization.ts`（Requester向けContract Versionの安全なResponse投影だけ）
- `src/control-server/request/request-api.ts`（既存Request APIからVersion Readを公開するために必要な最小変更だけ）
- `src/auth/server-bootstrap.ts`（既存Request Route依存関係への最小Composition接続だけ）
- `src/auth/server-runtime-owner.ts`（上記Composition参照の最小転送だけ）
- `tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts`
- `tests/integration/awop-09-04-c0-i1-request-contract-read.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-04-C0-I1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

上記以外の追加Pathが必要になった場合は実装を広げず、`partial` Reportで理由と必要な境界を返す。`src/control-server/analysis/**`はAWOP-08-09-C0が所有するため変更しない。

## 対象

- [x] 既存のRequest詳細GETでRequesterの承認前Requestに限り、`requestId`とProject Scopeへ束縛した最新の未承認Contract Versionを返す
- [x] 既存の`TaskContractVersionStorePort.readLatestPending({ projectContext, requestId })`または同等の受入済みPortを再利用し、Contract Versionの新しいStore／Schema／Migrationを作らない
- [x] Contract Version、Contract本文、Repository Scopeを既存の安全な公開Projection規則でシリアライズし、ResponseにSecret、Credential、Raw Log、Local Pathを含めない
- [x] Contract Versionが存在しない場合、またはRequest／Project／Requesterの結合が不正な場合にFail-closedなResponseを返す
- [x] Request詳細GETのRequester-only認可と、Approval POSTの既存Server側Version／Expected Version検証を維持する
- [x] 最小のUnit Testと専用`awop_test` DBを使うIntegration Testで、正常系と必要な否定系を検証する

## 対象外

- AWOP-09-04-C0のWeb画面、Browser API Client、UI Testの変更
- 新しいHTTP Endpoint、Approval／Request状態遷移、Approval Transaction、再承認、Conversationの変更
- Project Scope、Session、Role／Permission、CSRF、認証方式の再設計
- `TaskContractVersionStorePort`の永続化仕様、Schema、Migration、Contract本文の形式変更
- 承認済みProject参加者向け`approved-public-projection`の変更
- Protocol、Runner、Map、Human Gate、他Ticketの実装、Snapshot／画面E2E／全体回帰Test、新しいTest framework・依存Package・共有設定

## 受け入れ条件

- [x] Requesterが`CONTRACT_DRAFT`または`AWAITING_REQUESTER_APPROVAL`の自Requestを取得したとき、最新の未承認Contract VersionがResponseの`contractVersion`として返る
- [x] Contract Versionの`projectId`、`requestId`、`requesterUserId`、Version情報、Contract本文、Repository Scopeが対象Requestと一致し、不一致または不正な値は公開されない
- [x] 非Requester、未参加User、別Project、存在しないRequestからはRequest／Contract Versionの存在を推測できず、既存のNot Found／Unavailable境界を維持する
- [x] Pending VersionがないRequestでは、承認可能と誤認させるContract Versionを返さず、既存の有効なRequest Responseを維持する
- [x] GETはApproval、Request状態、Audit、Contract Versionを変更せず、Approval POSTは既存のRequester-only、stale Version、Expected Version検証を通過しない入力を拒否する
- [x] AWOP-09-04-C0のWeb API Clientが追加Endpointなしで既存Request詳細GETの`contractVersion`を利用できるResponse契約になっている

## 検証

- [x] Unit Test：Requester-only投影、Request／Project／Requester binding、pendingなし、不正Version／不正ContractのFail-closed
- [x] Integration Test：専用`awop_test` DBでContract Draft作成からRequester GETまでの正常系、非Requester／別Project／承認済みVersionの否定系
- [x] Approval POSTの既存stale／Expected Version境界が本変更で変わらないことを対象Testで確認する
- [x] `npm run db:validate`、対象Typecheck、対象Lint、`git diff --check`

## Coordinator開始ゲート（2026-09-15）

- AWOP-09-04-C0のWorker-2 Report（attempt-01）は`partial`で収集済み。Web実装、対象Lint／Typecheck／6 Test／Buildは成功しているが、Control Plane Request詳細GETがContract Versionを返さないため、C0のContract Version確認は未完了である。
- 現行Control Planeを確認し、承認済みProject一覧の`approved-public-projection`は承認後だけを対象とする一方、既存のContract Version StoreにはRequest単位の`readLatestPending`があることを確認した。この不足は既存Ticketの未完了作業ではなく、C0を受入可能にする接続Follow-upとして扱う。
- AWOP-08-09-C0のWorker-1は`src/control-server/analysis/**`だけを変更対象としており、本TicketのRequest／Route／Composition範囲とは競合しない。
- C0のWeb差分を変更せず、既存Request詳細GETを拡張する。新しい業務状態、認可、永続化契約は追加しない。
- 専用DB GateはSkipを成功Evidenceにせず、`RUN_DATABASE_INTEGRATION`を明示的に有効化した結果を受入Evidenceとする。

## Coordinator Dispatch（2026-09-15）

- 依存、Read／認可境界、Write Scope、最小Test範囲を確認して`BACKLOG`から`READY`へ更新した。
- `none`／`control-plane`でWorker-1へDispatchし、現在は`IN_PROGRESS`。AWOP-08-09-C0の`src/control-server/analysis/**`とは変更範囲を分離している。
- I1の受入後、Worker-2が保持するWeb C0差分の既存`contractVersion` adapterを追加Endpointなしで再確認し、C0の未確認ACを受入する。

## 実装メモ

承認前DraftをProject参加者向け公開Projectionへ流用しない。既存のRequester-only Request API、Project Scope、Contract Version Store、Contract validator／serializerを組み合わせ、画面側へ認可や状態機械を複製しない。新しい専用Endpointを増やす必要がある場合は、既存詳細GETを拡張できない理由をReportへ記録してCoordinatorのScope再確認を受ける。

## Coordinator Review（2026-09-15）

- Worker-1のattempt-01 Reportを確認し、Write Scopeへ`src/app/api/projects/[projectId]/requests/route.ts`の既存serializer再公開1行を追加したうえで`partial`として収集した。
- Requester-only pending Contract Version投影のUnit 5/5、関連Unit 12/12、対象Lint、`npm run db:validate`、`git diff --check`は成功した。専用`awop_test` DB Integration 2件はDB unavailableでSkip、対象Typecheckは既存AWOP-08の`conflict-review-trigger.ts`エラーで未完了である。
- SkipをAcceptance Evidenceへ繰り上げず、I1は`IN_PROGRESS`を維持する。`local-test-db`を明示したretryで専用DB Integrationを取得し、その後にTypecheckの既存エラーが本Ticketへ波及していないことを再確認する。
- attempt-02はWorker Hostの`local-test-db`環境プロファイルが安全な接続元を取得できず、Codex実行前に`blocked`となった。変更PathとTicket固有Validationはなく、これは再試行可能なHost／Transport条件であり、I1の業務状態を`BLOCKED`へ変更する根拠にはしない。

## Coordinator受入記録（2026-09-15）

- attempt-05のReportと既存Control Plane差分を確認した。Requester／Project／Request binding、Fail-closed serialization、pending Version境界、既存Approval／再承認境界を対象Unit／関連Unitで確認した。
- 対象Unit 5/5、Contract Version Store Unit 6/6、Requester Approval Unit 6/6、再承認Unit 14/14、対象ESLint、`npm run db:validate`、`git diff --check`が成功している。
- Coordinatorが専用`awop_test`を安全なローカルDB Gateで明示有効化し、Requester Contract Version Read Integrationを2 passed／0 failed／0 skippedで確認した。GETによる状態・Approval・Audit・Versionの不変性、非Requester／別Project／承認済み／pendingなしの否定系も含む。
- attempt-05の追加変更はなく、既存の6つのWrite Scope Pathを受入対象として確認した。全体Typecheckを妨げる既存の`conflict-review-trigger.ts`エラーは本TicketのScope外である。

## Coordinator PR記録（2026-09-16）

- 受入済みのControl Plane差分をTicketのWrite Scope 6ファイルに限定して分離し、[Control Plane PR #45](https://github.com/awop-work/awop-control-plane/pull/45)を作成した。
- PRの存在はTicket受入の代替ではなく、I1は既存のCoordinator受入Evidenceにより`DONE`、PRはCI／merge待ちとして管理する。
