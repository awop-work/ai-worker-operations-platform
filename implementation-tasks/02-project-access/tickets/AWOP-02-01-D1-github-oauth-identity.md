# AWOP-02-01-D1: GitHub OAuth／数値Identity／Session統合

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/02-project-access.md` 4.2、`requirements/09-interface-and-artifacts.md` 15.1・15.3、`requirements/10-deployment-and-quality.md` 18.3
- 対応AC：AC-20、20.1共通安全確認
- 親チケット：AWOP-02-01
- 依存：AWOP-02-01-D0、AWOP-02-01-D2、AWOP-02-01-D3

## 目的

D0のOAuth transaction境界、D2のApplication Session、D3のBrowser security契約を統合し、GitHub Loginを本人識別だけに使うOAuth start／callback経路を実装する。

## 対象

- [x] OAuth startでD0契約のStateを生成・bindingし、許可されたcallbackへだけ遷移させる
- [x] callbackでProvider response、State、expiry、one-time consume、tamper／replayを検証し、安全な失敗結果を返す
- [x] GitHubの数値Identityを既存Userへ一意に対応付け、同じ数値IDを別Userとして作成しない
- [x] 本人識別に必要なProvider情報を取得した直後にOAuth Tokenを破棄し、Application SessionをD2へ発行依頼する
- [x] D3のBrowser boundaryへSession発行結果を接続し、Cookie／Token／Provider responseをError／Logへ残さない
- [x] D0がcookie-backed OAuth Stateを選択した場合は、State transportをこの既存OAuth scope内だけで実装し、新しいSession Cookie責務やpersistence Schemaを追加しない

## Write Scope

- `src/app/api/auth/github/start/route.ts`
- `src/app/api/auth/github/callback/route.ts`
- `src/auth/github-oauth.ts`
- `tests/unit/github-oauth.test.ts`
- `tests/integration/github-oauth.test.ts`

D1はOAuth Route、Provider response検証、数値Identity、OAuth Token disposal、D2／D3統合の所有者である。D2のApplication Session／server-side State persistence Path、D3のCookie／CSRF／Logout Path、Project／Repository認可Pathを変更しない。

## 対象外

- Application Sessionのstore、Schema、Migration、issue／rotation／expiry／revocationの実装
- Browser Session Cookieのserialization、CSRF、Logout Route、表示名moduleの実装
- Project、Membership、Role、Capability、Repository Scope、Runner Credential、Invite／Mail、UI、AWOP-12横断E2E
- 実GitHub Credential、外部GitHub接続、Repository権限の要求・保存

## 受け入れ条件

- [x] start／callbackがD0のState binding、expiry、one-time consume、tamper／replay拒否と安全なfailure contractを満たす
- [x] 同じGitHub数値IDが同じUserへ対応付き、不要なRepository Scopeを要求しない
- [x] OAuth Tokenは本人識別に必要なProvider情報を取得した後に破棄され、Serverの保存Data、Error、Log、Test fixtureへ残らない
- [x] 成功時にD2のApplication Sessionを発行し、D3のBrowser boundaryへ接続できる。失効Session、CSRF、Cookie不正はD2／D3の契約へ委譲される
- [x] cookie-backed State選択時は、State transportをD1のOAuth scope内で完結し、新しいSession Cookie責務、persistence Schema、Migration、Packageを追加しない
- [x] 実GitHub Credentialや外部Service接続なしで、Provider response、State、Identity、Token disposalの正常／否定Testを再現できる

## 検証

- [x] OAuth start／callbackのUnit Test（Provider response、allowlist、State、expiry、tamper、replay、failure）
- [x] OAuth／Session／Browser境界のIntegration Test（同一数値ID、Session発行、Cookie接続、Token disposal）
- [x] 不正Provider response、State差替え、State再利用、失効Session、不要Scope、Error／Log redactionの否定Test
- [x] 実GitHub Credentialと外部Serviceを使わないfixture／mock境界の確認
- [x] `npm run typecheck`、対象Test、`git diff --check`

## 実装メモ

D1は依存順の最後に開始する。server-side Stateを選択した場合はD2のState storeを使い、cookie-backed Stateを選択した場合はD0で承認されたtransportをOAuth module内へ限定する。D1がApplication SessionやBrowser Cookieの仕組みを複製して依存循環を作らない。

## Coordinator Review (2026-08-26 continuation)

`awop-02-01-d1-identity-db-verify-20260826`のReport、Task専用Summary、実差分を確認し、検証Taskを`ACCEPTED`とした。既存の専用Docker Postgres環境で、同じGitHub数値IDが同じUserへ対応し、`githubAccountName`の同期、`displayName`／`version`の保持、異なる数値IDの別User化、ApplicationSessionからUserへのForeign Key接続を確認した。検証TaskによるRepository変更はない。

`awop-02-01-d1-identity-owner-wiring-20260826`のReport、Task専用Summary、実差分を確認し、owner wiring実装Taskを`ACCEPTED`とした。`src/auth/server-runtime-owner.ts`は、明示的な`upsertGithubIdentity`注入を維持しつつ、GitHub providerが構成される場合だけ既存PrismaClientからIdentity upsert adapterを既定注入する。対象Unit Test、strict compile、Lint、`npm run typecheck:web`、検証用`APP_BASE_URL`を使ったbuild、`git diff --check`をCoordinator側でも再検証して成功した。変更はownerと専用Unit Testに限定され、Production caller、Secret供給方式、環境変数名、Domainは追加していない。

D1のIdentity adapterとowner wiringは受入済みだが、OAuth start／callback、Provider response検証、OAuth Token disposal、D2／D3への実接続、および外部GitHub Credentialを使わない統合経路の全受入条件は未完了である。Production Composition caller、Secret／HMAC resolver、`APP_BASE_URL`／Domainの実値と実環境検証はDeploy Gateとして残るため、D1は`IN_PROGRESS`を維持する。

### Final integration verification

`awop-02-01-d1-oauth-final-integration-verify-20260826`のReport、Task専用Summary、実際のRepository状態を確認し、Verify Taskを`ACCEPTED`とした。Verify TaskによるProduct／Ticket／ADRの変更はなく、既存のOAuth start／callback、Stateのbinding・expiry・one-time consume、tamper／replay拒否、Provider errorの固定failure、Identity upsert、OAuth Token disposal、D2 Session issue、D3 Cookie接続がSourceとTestで一致することを確認した。

worker-2は専用ローカルDBでIdentity Integration Test 1件とApplication Session Integration Test 5件を成功させ、同じGitHub数値IDのUser再利用、account name同期、`displayName`／`version`保持、ApplicationSessionのUser接続を再確認した。Coordinator側ではOAuth Unit 5件、OAuth Integration 9件、Auth security 6件、`npm run typecheck:web`を再実行して成功した。Coordinator環境のDB再実行は`DATABASE_URL`未設定のためSkipとなったが、専用DB EvidenceとReport／Summaryの結果を照合した。対象Lint、Build、`git diff --check`も成功している。Buildには既存の`application-session-store.ts`由来の`node:crypto` Edge Runtime warningが残る。

D1のRepository内実装、Test、DB Evidenceは受入可能な状態である。一方、`configureAuthServerRuntimeOwner`へProvider／HMAC／Prisma／Secure／`APP_BASE_URL`を供給する実運用caller、Secret／HMAC運用、実Domain／callback URI、外部GitHub handshakeは未確認である。これらは未承認の方式を推測せずDeploy Gateとして残し、D1は`IN_PROGRESS`を維持する。Deploy Gate確定後にD1正式`DONE`を再判定する。

### W3 completion decision (2026-08-26)

W3のHuman Gateにより、本番Domain、VPS、systemd Credentialの実値、Production caller、外部GitHub handshakeを今回のW3受入範囲から除外し、実際のDomainとVPS準備後の後続Deploy Gateへ移管した。

`w3-awop-02-01-wave-end-quality-review-20260826`のReport、Summary、実差分をCoordinatorが確認し、D1のOAuth start／callback、Identity、Token disposal、D2／D3統合、Test、DB Evidence、責務分離をW3範囲で受入した。外部Resourceに依存しない受入条件と既存Validationは満たされ、Refactor Follow-upは不要と判定した。

以上により、D1はW3のRepository実装範囲を完了したため`DONE`とする。Production caller、Secret／HMAC運用、実Domain／固定callback URI、外部GitHub handshakeは後続Deploy Gateで確認する。

### Quality re-audit opened (2026-08-26)

環境依存Endpointの設定境界、`process.env`の所有箇所、OAuth Provider fileの責務と肥大化について追加確認中である。`w3-awop-02-01-config-responsibility-reaudit-20260826`は初回のW3完了レビューを補足する読み取り専用Taskであり、D1の完了状態は変更しない。問題が確認された場合だけ、別の挙動不変Refactor Follow-upを作成する。

### Quality re-audit decision (2026-08-26)

追加監査Task `w3-awop-02-01-config-responsibility-reaudit-20260826`を`ACCEPTED`とした。`github-oauth.ts`のGitHub Endpoint定数はProvider仕様として妥当で、client設定とcallback URIは注入境界に残り、Auth Routeの直接環境参照は確認されなかった。OAuth Provider fileの責務分割にP0／P1の問題はなく、Refactor Follow-upは作成しない。D1の`DONE`と、本番caller・実Domain・GitHub allowlistの後続Deploy Gateは維持する。

### Strict quality follow-up decision (2026-08-26)

D2内部の入力検証共通化と`expire.now`整理の挙動不変Refactorを、Report、Summary、実差分、対象Testと照合して受入した。OAuth Stateの公開Contract、State binding／consume、Provider Endpoint、callback Route、Identity、Token disposalは変更されていない。D1の`DONE`と、本番caller・実Domain・GitHub allowlistの後続Deploy Gateは維持する。
