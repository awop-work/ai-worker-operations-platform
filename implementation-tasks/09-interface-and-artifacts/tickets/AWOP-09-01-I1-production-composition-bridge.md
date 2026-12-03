# AWOP-09-01-I1: Request／AuditのComposition Root接続

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（既存C1／D1の工数へ二重計上しない）
- 対応要件：`requirements/02-project-access.md` 4.5、`requirements/03-request-contract.md` 6.1〜6.3、`requirements/09-interface-and-artifacts.md` 15.1・16.1・16.4
- 対応AC：AC-01、AC-03、AC-13、AC-20、20.1共通安全確認
- 親チケット：AWOP-09-01
- 移管元：AWOP-03-01-D1、AWOP-09-01-C1、AWOP-09-10-C1で未実施としたprocess-owned Composition Root接続
- 依存：AWOP-02-01-D2、AWOP-02-03-D3、AWOP-02-07-D0、AWOP-02-07-D1、AWOP-03-01-D1、AWOP-09-01-C1、AWOP-09-10-C1

## 目的

受入済みのRequest APIとAudit検索／詳細APIを、Auth Serverのprocess-owned Composition Rootから公開される依存関係へ接続する。

Request、Audit、Browser Session、Project Scopeの既存契約を組み合わせ、Routeが未設定時のUnavailable応答から、設定済みComposition経由の正常系へ進める。

## Write Scope

- `src/auth/server-bootstrap.ts`
- `src/auth/server-runtime-owner.ts`の本Ticketに必要な依存関係転送部分だけ
- `tests/unit/auth-server-bootstrap.test.ts`の本Ticketに必要なComposition bridge確認部分だけ
- `tests/unit/auth-server-runtime-owner.test.ts`の本Ticketに必要なprocess owner確認部分だけ
- `tests/integration/awop-09-01-production-composition/`
- `tsconfig.spikes.json`の既存AWOP Integration test収集から本TicketのNode／Jiti Integration Testを分離するための最小変更だけ（新しい`tsconfig`や`npm` scriptは追加しない）
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-01-I1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

現在の共有Worktreeに残る受入済み子Ticketの実装を検証対象として参照するため、次の既存差分も実行時の前提として許可する。

- `src/app/api/projects/[projectId]/requests/`
- `src/app/api/projects/[projectId]/audit/`
- `src/control-server/api/`
- `src/control-server/request/request-api.ts`
- `src/control-server/audit/`
- `src/control-server/persistence/audit-event-store.ts`

上記の既存差分はWorkerが変更しない。

Request／AuditのDomain処理、Repository、Schema、Migration、既存Routeの認証・認可判定、Keychain、Runner、`package.json`、Ticket状態、他TicketのSummaryは変更しない。

Ticket固有の新しい`tsconfig`や`npm` scriptを追加せず、既存の領域設定と直接Commandを再利用する。

## 対象

- `AuthServerRouteDependencies`へRequest／Audit bridgeの型付き依存関係を追加し、provider compositionからprocess ownerへ同じ参照を転送する
- Request bridgeが既存のBrowser Session認証、Project Scope認可、Request APIを利用することを確認する
- Audit bridgeが既存のBrowser Session認証、Project Scope認可、Audit Queryを利用することを確認する
- 設定済みprocess ownerから公開Routeを呼び出すsmoke／Integration Testを追加する
- Bridge未設定時に既存のfail-closedなUnavailable応答を維持する

## 対象外

- Request、Conversation、Audit Eventの業務規則や永続化契約の変更
- 新しい認証、Role／Permission、Project Scope、Session、Error分類の設計
- Queue、Artifact、Runner Credential、Transport、Keychain、外部Service、Migration
- Request／Audit以外のRouteをComposition Rootへ追加すること
- 未承認のProduction設定、Secret、Credential、環境変数の追加
- 新しい共有`tsconfig`、Ticket番号依存の`npm` script、全体回帰Commandの子Ticket反復

## 受け入れ条件

- [x] process-owned Auth Server Route Dependenciesが、既存RouteのRequest／Audit bridgeを型付きで公開する
- [x] 設定済みCompositionを通したRequest Routeが、Requester認証、Project Scope、既存Request APIを経由して正常系へ進む
- [x] 設定済みCompositionを通したAudit検索／詳細Routeが、既存Project Scope、Audit Queryを経由して正常系へ進む
- [x] RequestとAuditが同じprocess-owned認証境界を利用し、未参加Projectや他Userへ存在を返さない
- [x] Bridge未設定、依存関係不正、Composition未起動時に子の業務処理を開始せずUnavailable相当で停止する
- [x] 既存のRequest／Audit業務規則、C0 Store、認証・認可契約を重複実装しない

## 検証

- [x] `AuthServerRouteDependencies`とRuntime ownerの対象Typecheck
- [x] 対象Unit Test：Composition bridgeの型、参照転送、未設定時のfail-closed
- [x] 対象Integration Test：process-owned Request Route、Audit検索／詳細Routeのsmoke
- [x] 他User、他Project、未起動Composition、Bridge不正値の否定Test
- [x] 既存の領域設定または直接Commandによる対象Lint
- [x] `git diff --check`

## Coordinator PR CI再開（2026-09-02）

- PR #70のUnit Test、Typecheck、Buildが、#69／#71で追加されたRequest／Audit Routeがまだ`main`にない単独merge commit上で失敗した。これらのRouteを本Ticketへ複製したり、兄弟PRのファイルを変更したりしない。兄弟PR統合後に再検証する前提を保持する。
- 同じUnit Testでは、`tsconfig.spikes.json`の広い`tests/integration/awop-*/**/*.test.ts`収集が本TicketのNode／Jiti Integration TestをNodeNextのcompiled test群へ取り込み、既存のWeb／Auth import境界でTypeScriptエラーを出している。
- 本再開では、既存の領域設定からこのIntegration Testを適切に分離し、Ticket固有の新規設定を増やさず、I1の直接ValidationでTestを継続確認する。
- これは作業途中のCI修正であり、外部Blockerとして扱わず`IN_PROGRESS`を維持する。

## Coordinator受入確認（2026-09-02）

- Worker-1のattempt-01 Report、Summary、実差分を確認した。
- 対象Unit 16件、process-owned Composition Integration 1件、`npm run typecheck:web`、対象Path ESLint、`git diff --check`が成功した。
- 変更は本TicketのWrite Scope内で、Request／Auditの既存契約を再利用している。Ticket固有の`tsconfig`、`npm` script、Domain／Repository／Migration、認証規則、Keychain、Runner設定は追加していない。

## 実装メモ

AWOP-03-01-D1、AWOP-09-01-C1、AWOP-09-10-C1はRouteとPortを注入可能にしたが、process-owned Composition Rootへの接続を対象外としている。

このTicketでは、既存のRoute依存関係をAuth ServerのCompositionからforwardする境界だけを追加する。

Request APIとAudit Queryの生成方法が既存の依存注入契約で確定していない場合は、業務処理やProvider選定を推測せず、Coordinatorへ返す。
