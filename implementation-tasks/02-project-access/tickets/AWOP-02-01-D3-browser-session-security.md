# AWOP-02-01-D3: Browser Session Cookie／CSRF／Logout境界

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/02-project-access.md` 4.2、`requirements/09-interface-and-artifacts.md` 15.1・15.3、`requirements/10-deployment-and-quality.md` 18.3
- 対応AC：AC-20、20.1共通安全確認
- 親チケット：AWOP-02-01
- 依存：AWOP-02-01-D0、AWOP-02-01-D2

## 目的

D2のApplication Session契約をBrowserの信頼境界へ接続し、Session Cookie、CSRF、Logout、表示名fallbackを一つの非重複したBrowser security scopeとして実装する。

## 対象

- [x] Application SessionをBrowser Cookieへ載せるserialization、HttpOnly／Secure／SameSite／Path／expiryを実装する
- [x] logout時のSession失効呼出しとCookie clearを実装し、失効前後のCookieを再利用できないようにする
- [x] 状態変更要求のCSRF token、Origin等の境界を検査し、missing／invalid／cross-originの要求を拒否する
- [x] `displayName`を優先し、未設定時に`githubAccountName`へfallbackする安全な表示用値を提供する
- [x] Cookie、CSRF token、Session material、OAuth TokenをError／Logへ出さない認証境界Testを追加する

## Write Scope

- `src/auth/session-cookie.ts`
- `src/auth/csrf.ts`
- `src/auth/display-name.ts`
- `src/auth/server-bootstrap.ts`
- `src/auth/server-runtime-owner.ts`
- `src/instrumentation.ts`
- `src/app/api/auth/logout/route.ts`
- `tests/unit/auth-browser-boundary.test.ts`
- `tests/unit/auth-server-bootstrap.test.ts`
- `tests/unit/auth-server-runtime-owner.test.ts`
- `tests/integration/auth-security.test.ts`

D3はBrowser Cookie／CSRF／Logout Route／表示名と、D2 RuntimeをBrowser Routeへ狭く供給するServer provider、および認証Server Processの起動・共有依存・終了を管理するRuntime ownerの所有者であり、D2のSession persistence PathとD1のOAuth Route／OAuth moduleを変更しない。新しいSession Cookie専用のSchema、Migration、Session lifecycleをD3へ追加しない。Runtime ownerは標準Next.js Node起動境界から構成し、外部注入されたHmacKeyResolver等をproviderへ渡すだけで、Secretの具体的な取得方式や`process.env`のRoute依存を追加しない。

## 対象外

- OAuth start／callback、State生成・保存・consume、GitHub API、数値Identity upsert、OAuth Token lifecycle
- Application Sessionのstore、Schema、Migration、issue／rotation／revocationの実装
- Project、Membership、Role、Capability、Project Scope、Repository Scope、Runner Credential、Invite／Mail、UI、横断E2E

## 受け入れ条件

- [x] Browser CookieがD2のSession契約と接続し、必要なHttpOnly／Secure／SameSite／Path／expiryを持ち、Logoutで確実にclearされる
- [x] missing／invalid CSRF、許可されないOrigin、失効Sessionを伴う状態変更要求を拒否する
- [x] Logout後のCookieとSessionを再利用できず、D2の失効結果とBrowserのclear結果が一致する
- [x] `displayName`を優先し、未設定時だけ`githubAccountName`へfallbackする。Project内データや不要な個人情報をBrowserへ渡さない
- [x] Error／Log／Test fixtureへCookie、CSRF token、Session material、OAuth Tokenを平文で記録しない
- [x] 認証Server Runtime ownerが標準Next.js Node起動境界でProcess単位のPrismaClient lifecycleとprovider構成を所有し、Routeへは狭い依存だけを渡す。RequestごとのPrisma、Route内のSecret／`process.env`、未承認のglobal singleton、custom serverを使わない
- [x] D1がOAuth callbackからD2のSession発行とD3のBrowser boundaryへ接続でき、D3自身はOAuth Routeを所有しない

## 検証

- [x] Cookie属性、expiry、clear、失効後再利用のUnit／Integration Test
- [x] missing／invalid CSRF、Origin不一致、認証境界の否定Test
- [x] displayName優先／githubAccountName fallbackと最小表示DTOのTest
- [x] Error／Log redactionとProject／Repository情報を漏らさないことの確認
- [x] `npm run typecheck`、対象Test、`git diff --check`

## 実装メモ

D3はBrowser側のSession表現と状態変更保護だけを所有する。OAuth Stateがcookie-backedの場合も、State transportはD1の既存OAuth scopeで扱い、D3へ新しいSession Cookie責務を追加しない。Project Scope認可と横断E2EはAWOP-02-01の対象外である。

## Coordinator Review

`awop-02-01-d3-browser-boundary-explore-20260825`のReportと実差分を確認した。D3の指定Pathは未作成で、ExploreによるRepository変更はない。D2の正式TicketはDONEであり、D3のScopeとD2／D1のScopeに直接の重複はない。

`awop-02-01-d3-auth-composition-20260825`を別Taskとして実施し、Coordinatorが実差分と検証結果を確認して`ACCEPTED`とした。これにより、D2の`ApplicationSessionService`、`PrismaApplicationSessionStore`、`PrismaOAuthStateStore`、`HmacKeyResolver`を注入するcomposition境界は確定した。FactoryはSecret、`process.env`、Cookie／CSRF／HTTP仕様を取得・所有しない。

`awop-02-01-d3-browser-core-20260825`はCookie／CSRF／displayNameの純粋なHelperとUnit Testを実装し、Coordinatorが実差分と13件の再検証結果を確認して`ACCEPTED`とした。`awop-02-01-d3-route-composition-explore-20260825`の調査では、Logout HandlerへはD2の狭い`revoke`依存、正規化済み`allowedOrigin`、production Secure flagだけを注入するのが最小境界と確認できた。一方、Next.jsの実`POST`へこれらを供給するRoute外のServer provider／bootstrapはまだ存在しないため、Logout Routeの実装前にその所有PathとLifecycleを別Taskで確定する必要がある。

`awop-02-01-d3-server-bootstrap-explore-20260825`のAttempt 3 Report、Task専用Summary、実差分、検証結果を確認し、Explore Taskを`ACCEPTED`とした。providerの実装Scopeは`src/auth/server-bootstrap.ts`と`tests/unit/auth-server-bootstrap.test.ts`に限定し、注入済みPrismaClient／HmacKeyResolver／HMAC environment／APP_BASE_URL値／Secure flagから、Routeへは`revoke`、正規化済み`allowedOrigin`、`secure`だけを返す。PrismaClientの生成・disconnect、Secret取得、Key rotation、singleton、`process.env`のRoute依存はこのproviderへ追加しない。

`awop-02-01-d3-server-provider-20260825`のReport、Task専用Summary、実差分を確認し、provider実装Taskを`ACCEPTED`とした。`src/auth/server-bootstrap.ts`は既存D2 Runtimeと`readHttpOrigin`を再利用し、6件のUnit Test、対象Lint、`npm run typecheck:web`、strict compile、`git diff --check`をCoordinator側でも再検証して成功した。変更はprovider、専用Unit Test、専用Summaryに限定され、PrismaClient／Secret／`process.env`／singletonの生成・取得やD2／D3 helper／D1／Logout Routeの変更はない。

`awop-02-01-d3-csrf-response-decision-prep-20260825`のReport、Task専用Summary、実差分を確認し、Explore Taskを`ACCEPTED`とした。既存RepositoryにはCSRF拒否の具体的な固定HTTP Response契約がなかったため、Human GateでHTTP `403 Forbidden`、Body `{"error":"AUTH_CSRF_REJECTED"}`を正式決定した。CSRF tokenのmissing／invalid／Cookie・Header mismatch／Origin不一致は同じResponseへ収束し、D2 revokeと両Cookie clearを行わない。

`awop-02-01-d3-outer-runtime-entry-explore-20260825`のReport、Task専用Summary、実差分を確認し、Explore Taskを`ACCEPTED`とした。現行RepositoryにはNext.js実POSTへproviderを供給するouter runtime entry、PrismaClient lifecycle owner、HmacKeyResolver供給境界が存在しない。`next.config.ts`、Local Runner、requestごとのPrisma生成、未承認のglobal singletonを代用せず、別TaskでownerのPathとlifecycleを確定する。

Human Gateでouter runtime ownerの役割を確定した。これはAWOP全体のオーケストレーション基盤ではなく、認証Server ProcessのComposition Rootである。標準Next.js Node起動境界の`register()`からProcess単位のownerを初期化し、長寿命PrismaClientの生成・共有・終了時disconnectと、注入済み設定からのprovider構成を担う。Routeへは`revoke`、`allowedOrigin`、`secure`だけを供給し、RequestごとのPrisma、Route内のSecret／`process.env`、未承認のglobal singleton、custom serverは採用しない。Secret供給元・環境変数名・Key形式はDeploy Gateに残す。

`awop-02-01-d3-server-runtime-owner-20260825`のReport、専用Summary、実差分を確認し、owner実装Taskを`ACCEPTED`とした。`src/auth/server-runtime-owner.ts`は注入された`createPrismaClient`とprovider設定からProcess単位のPrisma／providerを一度だけ構成し、stop時のdisconnect、冪等性、固定Error、Route向けの狭い依存を実装している。`src/instrumentation.ts`は標準Next.js `register()`境界へ接続し、具体的なSecret供給元や環境変数名を読まない。Coordinator側で対象Unit Test 4件、対象strict compile、対象Lint、`npm run typecheck:web`、`APP_BASE_URL`に検証用Originを注入した`npm run build:web`を再実行して成功した。実際の`next start`では、ownerを構成するcallerが未登録の場合に固定の`AUTH_SERVER_RUNTIME_NOT_CONFIGURED`でfail-closedすることも確認した。

owner実装後も、Repository内には`configureAuthServerRuntimeOwner`へ承認済み設定を供給する本番callerと、終了時に`stop()`を呼ぶ運用経路がない。これはWorkerが未承認のSecret方式、環境変数名、Key形式、custom serverを発明しなかったために残るDeploy／Composition Gateであり、owner実装の不備としてScopeを拡張しない。これらが確定するまで、実環境のAuth POST起動は未完了として扱う。

元の`awop-02-01-d3-logout-route-20260825`は、Attempt 1の実装後も未承認の503 Response Body修正がAttempt 2／3で反映されなかったため、既存差分を保持したまま`CANCELED`とした。Follow-upの`awop-02-01-d3-logout-route-503-body-fix-20260826`では、D2／Runtime障害を空BodyのHTTP `503`へ修正し、Coordinatorが実差分、対象6件Test、Lint、`npm run typecheck:web`、`npm run build:web`、`git diff --check`を確認して`ACCEPTED`とした。403の固定Body、204と両Cookie clear、503時のCookie維持、ownerの狭い依存は維持されている。

設計Gateは完了し、D3の実装を開始できる状態になった。許可Originの本番実値とDomain実値だけは、既存の`APP_BASE_URL`へ注入するデプロイ前Gateとして残す。

- Session Cookie名はHuman Gateで`__awop_session`、CSRF Cookie名は`__awop_csrf`に確定し、CSRF transportはDouble Submit Cookie方式（別の非HttpOnly Cookieと`X-CSRF-Token` Headerの比較）、token形式はServer生成の32バイト暗号学的乱数をbase64url化する方式に確定した。許可Originは既存の`APP_BASE_URL`を`readHttpOrigin`で正規化し、D3へ単一の`allowedOrigin`として注入する。Logoutは`POST /api/auth/logout`、成功・既に無効なSessionは空の`204 No Content`、両Cookieのclearに確定した。CSRF拒否時はHTTP `403 Forbidden`、Body `{"error":"AUTH_CSRF_REJECTED"}`を返し、D2を呼ばず、両Cookieをclearしない。D2 store障害時は`503 Service Unavailable`を返し、Logout成功とは扱わず、両Cookieをclearしない。
- DomainはADRどおりhost-onlyのままとし、本番Domain実値はデプロイ前Gateへ残す。未承認のToken、Origin、Secret値はRepositoryへ記録しない。

設計Gateは完了しており、CSRF拒否Response、outer runtime owner、Logout Route、Browser security Integration Testを含むD3実装基盤は受入済みである。本番caller／shutdownのDeploy Gateと、D1からのOAuth callback統合確認が残るためD3は`IN_PROGRESS`を維持する。Logout Route契約は確定したため、D1はOAuth実装へ着手できる。

### Runtime shutdown follow-up

`awop-02-01-d3-runtime-shutdown-20260826`のReport、Task専用Summary、実差分を確認し、runtime shutdown実装Taskを`ACCEPTED`とした。`src/instrumentation.ts`はNode runtimeの`register()`から構成済みownerを一度だけ起動し、`NEXT_MANUAL_SIG_HANDLE=1`の標準Node起動時だけSIGTERM／SIGINTを受けてownerの`stop()`を一度実行する。`package.json`のproduction start scriptもこの手動Signal処理を有効化している。対象Unit Test、`npm run typecheck:web`、対象Lint、build、Package JSON検証、`git diff --check`をCoordinator側でも再検証して成功した。buildには既存の`node:crypto` Edge警告だけが残り、shutdown追加による新規警告はない。

実際の本番`next start`とSignal送信によるE2Eは、Production Composition caller、Secret／HMAC resolver、`APP_BASE_URL`／Domain実値が未確定のため未実施である。D1 OAuth callbackとの実接続も残っているため、D3は`IN_PROGRESS`を維持する。

### W3 completion decision (2026-08-26)

W3のHuman Gateにより、本番Domain、VPS、systemd Credentialの実値、Production caller、外部Health／メール監視を今回のW3受入範囲から除外し、実際のDomainとVPS準備後の後続Deploy Gateへ移管した。

`w3-awop-02-01-wave-end-quality-review-20260826`のReport、Summary、実差分をCoordinatorが確認し、D3のCookie／CSRF／Logout、displayName、Server provider、Runtime owner、shutdown、D1統合、Test、責務分離をW3範囲で受入した。既存Edge warningと未接続display-name helperは非ブロッキングであり、今回のRefactor Follow-upは不要と判定した。

以上により、D3はW3のRepository実装範囲を完了したため`DONE`とする。Production caller、Secret／HMAC運用、実Domain／`APP_BASE_URL`、Signal E2E、外部Health／メール監視は後続Deploy Gateで確認する。

### Quality re-audit opened (2026-08-26)

`process.env`／Endpoint設定の所有境界、Server bootstrap／Runtime owner／Store fileの責務と肥大化について追加確認中である。`w3-awop-02-01-config-responsibility-reaudit-20260826`は初回のW3完了レビューを補足する読み取り専用Taskであり、D3の完了状態は変更しない。問題が確認された場合だけ、別の挙動不変Refactor Follow-upを作成する。

### Quality re-audit decision (2026-08-26)

追加監査Task `w3-awop-02-01-config-responsibility-reaudit-20260826`を`ACCEPTED`とした。`APP_BASE_URL`等の環境入力はbootstrap／owner側で検証・注入され、Auth Routeの直接`process.env`参照やServer bootstrap／Runtime ownerのP0／P1責務重複は確認されなかった。Application Session Storeの545行はP2観察に留まり、今回のD3に対するRefactor Follow-upは作成しない。D3の`DONE`と、本番caller・Secret／HMAC運用・Signal／Healthの後続Deploy Gateは維持する。

### Strict quality follow-up decision (2026-08-26)

厳格レビュー後のRefactorはD2内部の入力検証とStore内部Contractだけを対象とし、Cookie、CSRF、Logout、bootstrap／runtime owner、公開Routeの責務とContractを変更していない。対象Test、Lint、Typecheck、Build、file-size、差分、競合をCoordinatorが確認して受入した。D3の`DONE`と、本番caller・Secret／HMAC運用・Signal／Healthの後続Deploy Gateは維持する。
