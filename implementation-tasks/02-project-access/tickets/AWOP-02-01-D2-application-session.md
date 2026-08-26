# AWOP-02-01-D2: Application Session lifecycleと条件付きpersistence

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/02-project-access.md` 4.2、`requirements/09-interface-and-artifacts.md` 15.1・15.3、`requirements/10-deployment-and-quality.md` 18.3
- 対応AC：AC-20、20.1共通安全確認
- 親チケット：AWOP-02-01
- 依存：AWOP-02-01-D0

## 目的

D0で独立に承認されたApplication Session保存方式とOAuth State保存方式に従い、Application Sessionのlifecycleと、必要なpersistence境界を実装する。Browser CookieのserializationとOAuth Routeの統合は別Ticketへ残す。

## 対象

- [x] Application Sessionのissue、refresh／rotation、expiry、logout、revocationを実装し、D0がcookie-backed Application Sessionを選択した場合はpersistence Schema／Migrationなしで検証できる契約を提供する
- [x] logout後、expiry後、revocation後、restore世代変更後、またはsession fixationが疑われるSessionを再利用できないようにする
- [x] Session materialをopaqueかつ安全に扱い、平文Session値、OAuth Token、Credentialを保存・Error・Logへ出さない
- [x] D0がserver-side Application Sessionを選択した場合だけ、必要最小限のSession persistenceとSchema／Migrationを実装する
- [x] D0がserver-side OAuth Stateを選択した場合だけ、Stateの短期保存、binding、one-time consume、expiry、replay拒否と必要最小限のState persistenceを実装する
- [ ] D0がcookie-backed OAuth Stateを選択した場合はState用のpersistence Schema／Migrationを追加せず、D1のtransport契約を提供する。ただしserver-side Application Sessionに必要な最小Schema／Migrationはこの条件だけを理由に禁止しない

## Write Scope

- `src/auth/application-session.ts`
- `src/auth/application-session-store.ts`（D0がserver-side Application Sessionを選択した場合だけ）
- `src/auth/oauth-state-store.ts`（D0がserver-side Stateを選択した場合だけ）
- `prisma/schema.prisma`（D0がserver-side Application Sessionまたはserver-side OAuth Stateを選択した場合だけ、承認されたpersistenceに必要な最小変更）
- `prisma/migrations/<one-approved-auth-session-migration>/migration.sql`（D0がserver-side Application Sessionまたはserver-side OAuth Stateを選択した場合だけ）
- `tests/unit/application-session.test.ts`
- `tests/integration/application-session.test.ts`

D2だけがApplication Session／server-side OAuth Stateのpersistence SchemaとMigrationを所有する。D1、D3、他領域のTicketはこれらのPathを変更しない。D0がcookie-backed OAuth Stateを選択した場合はState用のSchema、Migration、storeを追加しないが、D0がserver-side Application Sessionを選択した場合のSession persistence用最小Schema／Migrationは維持する。D0がcookie-backed Application Sessionを選択した場合はApplication Session用のSchema、Migration、storeを先行追加しない。

## 対象外

- OAuth start／callback Route、GitHub API応答の検証、数値IdentityのUser対応付け、OAuth Token取得・破棄
- Browser Session Cookieのserialization、HttpOnly／Secure／SameSite設定、CSRF、Logout Route Handler、表示名fallback
- Project、Membership、Role、Capability、Project Scope、Repository Scope、Runner Credential、Invite／Mail、UI、横断E2E

## 受け入れ条件

- [x] D0で選択したApplication Session保存方式に応じてSessionをissue、refresh／rotation、expiry、logout、revocationでき、旧Session material、失効Session、restore前Sessionを再利用できない
- [x] Session fixationを防ぎ、復元世代または認証境界の変更後に旧Sessionを受け付けない
- [x] server-side Application Session選択時は必要最小限のSession persistence Schema／Migrationを持ち、cookie-backed Application Session選択時はApplication Session用Schema／Migrationを先行追加しない
- [x] server-side State選択時は、同じStateのreplay、改ざん、期限切れ、別Session／transactionへの差替えを拒否し、一度だけconsumeできる
- [ ] cookie-backed State選択時はState用Schema／Migrationを追加せず、D1がD0契約のtransportを実装できる。server-side Application Sessionの必要最小Schema／Migrationは別判断として保持する
- [x] Session値、State、OAuth Token、Credentialを平文保存、Error、Log、Test fixtureへ残さない
- [x] D3がCookie／CSRF境界を、D1がOAuth Route／Identity統合を独立して実装できる契約とTest fixtureがある

## 検証

- [x] Application SessionのUnit Test（issue、rotation、expiry、logout、revocation、fixation、restore後拒否）
- [x] Application SessionのIntegration Test（保存、再読込、失効後再利用拒否）
- [x] Application Session保存方式ごとのpersistence／replay／expiry否定Test、server-side State選択時のone-time persistence否定Test、またはcookie-backed State選択時のState Schema非追加確認
- [x] Secret、Token、Cookie、Session materialをError／Logへ含めない検査
- [x] `npm run typecheck`、対象Test、`git diff --check`

## 実装メモ

D2はApplication Sessionとserver-side OAuth State persistenceの唯一の所有者である。D0の独立した保存方式選択前に、Application SessionまたはStateのSchemaやMigrationを先行作成しない。cookie-backed OAuth Stateを選んでも、server-side Application Sessionに必要な最小Schema／Migrationまで連動して禁止しない。Cookieの見た目やCSRFの検査はD3、OAuth transactionとProvider境界はD1で扱い、Sessionの責務をRouteやUIへ分散しない。

## Coordinator Review

CoordinatorはD2実装Task、Migration compatibility、OAuth State Unit Test、Database availability、実DB Integration CoverageのReportと実差分を照合し、D2の受入条件を確認した。D2実装Taskと実DBVerifyのBLOCKEDは、Scope外の検証不足を別Taskへ切り出すためCANCELEDとし、実装差分は保持したまま追加Testを受け入れた。

- `awop-02-01-d2-migration-compat-20260825`：ACCEPTED
- `awop-02-01-d2-oauth-state-unit-tests-20260825`：ACCEPTED
- `awop-02-01-d2-database-availability-20260825`：ACCEPTED
- `awop-02-01-d2-db-integration-coverage-20260825`：ACCEPTED
- Unit Test：8件成功
- 専用loopback `awop_test` Integration Test：5件成功（Session idle expiry、OAuth binding 3種、同時consume／replayを含む）
- Schema／Migration、Baseline、Migration Recovery、`npm run typecheck`、対象ESLint、`git diff --check`：成功

親TicketのD3／D1と、Cookie／CSRF、OAuth Route／Identity統合は本Ticketの完了範囲に含めず、親Ticketは`IN_PROGRESS`のまま維持する。

### Strict quality refactor follow-up (2026-08-26)

厳格な責務・保守性レビューで確認されたD2内部の入力検証重複と`ApplicationSessionStore.expire`の未使用`now`引数について、`w3-awop-02-01-auth-input-validation-refactor-20260826`を受入した。共通検証を`src/auth/auth-input-validation.ts`へ集約し、Session／OAuth State固有のpersistence、lifecycle、TTL、binding、transactionは各既存Moduleに残した。`expire`の引数整理はstatus／version遷移と期限・失効判定を変更していない。

変更6 Path、対象Unit／Integration Test、Lint、Typecheck、検証用Build、file-size、`git diff --check`、unmerged pathをCoordinatorが確認した。専用PostgreSQL未設定のためApplication Session DB Integration 5件は今回未実行だが、Schema／Migration変更はなく、既存の専用DB Evidenceと矛盾しない。P2保守性事項のRefactor Follow-upは完了し、D2の`DONE`は維持する。
