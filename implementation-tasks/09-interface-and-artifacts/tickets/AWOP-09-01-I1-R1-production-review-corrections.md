# AWOP-09-01-I1-R1: Production Compositionレビュー修正

- 状態：DONE
- 優先度：P0
- 見積もり：1.5人日
- 対応要件：[02 ProjectとAccess](../../../requirements/02-project-access.md) 節4.5、[03 RequestとContract](../../../requirements/03-request-contract.md) 節6.1〜6.3、[09 InterfaceとArtifacts](../../../requirements/09-interface-and-artifacts.md) 節15.1、16.4
- 親チケット：AWOP-09-01-I1
- 依存：AWOP-09-01-C0、AWOP-09-01-C1、AWOP-09-01-I1、AWOP-09-01（#69 Request Route、#71 Audit visibility契約）
- 関連PR：#70

## 目的

PR #70のレビューで確認された仕様境界の不足を、既存のC0/C1契約とprocess-owned Compositionを再利用して修正する。Production Request mutationがC0のSchema／Version／Payload／Size検証を迂回せず、RequestとAuditが同一のBrowser認証／Project Scope境界を通り、AuditのRequest／Contract privacy境界をProduction Composition smokeで検証できる状態にする。

## Write Scope

- `src/app/api/projects/[projectId]/requests/route.ts`：既存Request POSTをC0 validation後の経路へ接続する
- `src/auth/server-bootstrap.ts`：process-owned Browser認証／Project ScopeからRequest／Audit bridgeを構成する
- `src/auth/server-runtime-owner.ts`：共有境界を維持したRuntime owner forwardingを実装する
- `tests/integration/awop-09-01-production-composition/production-composition.test.ts`：Request C0境界、共有認証境界、同一Project内Audit privacyのsmokeを追加する
- `tests/unit/auth-server-bootstrap.test.ts`：共有Browser境界と不正Compositionのunit testを追加する
- `tests/unit/auth-server-runtime-owner.test.ts`：Runtime ownerの共有境界を確認するunit testを追加する
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-01-I1-R1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/control-server/api/internal-api-auth.ts`、`src/shared/internal-api-contract.ts`、`src/control-server/api/request-route.ts`、`src/control-server/api/audit-collection-route.ts`、`src/control-server/audit-event-query.ts`、既存C0/C1/I1 Ticket、既存Summaryは読み取り専用とする。C0/C1の変更が不可避な場合は、Coordinatorへ返してScopeを再確認する。新しい`tsconfig`、npm script、依存Package、重複する認証・権限・Domainルールは追加しない。

## 対象

- Production Request POSTは、認証または状態変更より前に既存C0のVersion／Schema／Payload／Size validationを完了し、validationを通らない入力で`requestApi.create()`を呼び出さない
- Request／Audit bridgeはprocess ownerが所有する同一のBrowser Session認証／Project Scope境界から構成し、異なる境界を持つCompositionを起動可能にしない
- Production Audit smokeは同一Projectの非Requesterを`PROJECT_VIEW`まで通し、privateなREQUEST／CONTRACT Auditを`resolveVisibility`で非表示にする。`search(input, options)`への`viewerUserId`／visibility resolver forwardingとhidden rowのlimit境界も確認する

## 対象外

- Request／AuditのDomain処理やC0 Schemaそのものの再設計
- 新しい認証方式、権限Catalog、Project Scope仕様、Audit visibility仕様の追加
- PR #70のMerge、既存CI設定の変更

## 受け入れ条件

- [x] C0 Schema／Version／Payload／Size validationを通らないProduction Request入力では認証・状態変更が進まず、`requestApi.create()`も呼ばれない
- [x] RequestとAuditが同一process-owned Browser認証／Project Scope境界を使用し、異なるboundaryを渡したCompositionはfail closedすることがtestで確認できる
- [x] 同一Projectの非RequesterがProject閲覧権限を持つ場合でもprivate REQUEST／CONTRACT Auditの詳細・存在・件数を得られず、visibility resolverとviewerUserIdがquery境界へ渡される
- [x] 既存の正常系、fail-closed、CSRF／Project Scope境界を壊さず、既存C0/C1契約・Domain処理・設定数を増やさない

## 検証

- [x] Request routeのC0 validation順序とstate mutation抑止のfocused test
- [x] Auth bootstrap／runtime ownerの共有boundaryおよび不正Composition否定unit test
- [x] Production Compositionの同一Project privacy／hidden-row limit／options forwarding integration test
- [x] `npm run typecheck:web`
- [x] 対象ESLint、必要な`npm run build:web`、`git diff --check`

## Acceptance Evidence

- `tests/unit/auth-server-bootstrap.test.ts`: 10/10 passed
- `tests/unit/auth-server-runtime-owner.test.ts`: 8/8 passed
- `tests/integration/awop-09-01-production-composition/production-composition.test.ts`: 1/1 passed
- `tests/integration/awop-03-01-request-api.test.ts`: 8 passed、4 DB-dependent skipped
- `npm run typecheck:web`: passed
- `npm run build:web`: passed（既存Edge Runtimeの`node:crypto` warningのみ）
- 対象ESLint: passed
- `git diff --check`: passed
- Production RequestはEnvelopeのSchema／Version／Payload／Size検証を認証前に通過させ、invalid inputで認証・Request作成を行わないことを確認
- Request／Auditはprocess-ownedの同一Browser認証／Project Scope関数から構成され、異なる認証boundaryのCompositionがfail closedすることを確認
- 同一Projectの`user-b`が`PROJECT_VIEW`を通過しても、REQUEST／CONTRACT Auditはvisibility resolverで非表示となり、hidden rowを補充してlimitを満たすqueryと`viewerUserId`／resolver forwardingを確認

## 実装メモ

- 既存の`BrowserInternalApiAuthMiddleware`、`InternalApiRequest`、`InternalApiLimitProfile`、Request／Audit route契約を再利用し、adapterを追加する場合も一つのprocess-owned境界に閉じる。
- C1/I1のFormal Ticket状態とEvidenceの同期は、Workerの差分・Acceptance Criteria・ValidationをCoordinatorが確認した後に行う。
- Repository全体のFull Checkは、変更後PR HeadのCIまたはIntegration Gateへ委譲し、子Ticketで機械的に重複実行しない。
