# ADR 0005: OAuth StateとApplication Sessionの境界

- 状態: AWOP-02-01-D0で採用。D2、D3、D1の実装開始条件を定義する
- 日付: 2026-08-25
- 対象: AWOP-02-01-D0、AWOP-02-01-D2、AWOP-02-01-D3、AWOP-02-01-D1
- 対応要件: `requirements/02-project-access.md` 4.2、`requirements/09-interface-and-artifacts.md` 15.1・15.3、`requirements/10-deployment-and-quality.md` 18.3
- 対応AC: AWOP-02-01のAC-20、20.1共通安全確認

## 背景

GitHub Loginは本人識別だけに使い、OAuth Tokenを保持せず、アプリケーション独自のSessionへ切り替える。
BrowserはSession CookieでControl Serverへ接続し、Projectへの参加状況は認証主体とMembershipから毎回判定する。
Backup復元後は復元世代を更新し、復元前のBrowser Sessionを失効させて再ログインを要求する。

OAuth StateとApplication Sessionは、どちらもBrowserを経由するが、役割と寿命が異なる。
OAuth Stateは一回のLogin transactionをcallbackへ結び付ける短期の値であり、Application SessionはLogin後の認証状態を表す。
一方の保存方式を理由に、もう一方の保存方式を決めてはならない。

ADR 0002は初期業務TableへBrowser SessionとSession Cookieを先行追加せず、認証境界を後続で定義する方針を採用している。
本ADRは保存方式と責務を決めるが、認証Package、具体的なSchema、Migration、Session method、Cookieのserialization方式は決めない。

## 決定

OAuth StateとApplication Sessionには、次の保存方式を採用する。

| 対象 | 採用方式 | 保存対象 | 採用理由 |
| --- | --- | --- | --- |
| OAuth State | `server-side persistence` | 環境と用途を分離したversioned HMAC digest、Login transactionとのbinding、Providerとcallback routeの識別子、発行時刻、期限状態、消費状態、発行時の復元世代 | callbackでの照合とone-time consumeをControl Serverの原子的な判定へ置き、replayとtamperをBrowser側の値だけに依存しないため |
| Application Session | `server-side persistence` | 環境と用途を分離したversioned HMAC digest、User ID、発行時の復元世代、lifecycle状態、発行・更新・失効の監査時刻、rotationのversion | issue、rotation、expiry、logout、revocation、restore後失効を一つのServer側の正本で判定するため |

BrowserまたはProviderへ渡すStateとSession materialはopaqueな値として扱い、Serverの保存Data、Error、Log、Test fixtureへ平文で複製しない。
Server側へ保存するdigestは、環境と用途ごとに分離したversioned HMACで生成する。
OAuth StateとApplication SessionでHMAC用途を分け、環境間でKeyを共有しない。
Session materialはSessionのissueまたはrotationごとに新しい乱数から生成する。

この選択は、既存の業務Schemaへ認証Tableを直ちに追加する指示ではない。
D2が後続実装で必要最小限のpersistenceを設計し、SchemaとMigrationを同じ承認済み範囲で追加する。

### Trust Boundary

BrowserとOAuth Providerは、入力と保持値を信頼しない外部境界として扱う。
Control Serverは、StateとApplication Sessionの有効性、Userとの対応、復元世代、失効状態を判定する正本である。
Local RunnerはBrowser認証の経路に参加せず、OAuth Token、Session material、Browser Cookieを受け取らない。

| 境界 | 信頼するData | 境界で拒否するDataまたは操作 |
| --- | --- | --- |
| Browser → Control Server | Serverが発行したSession materialの提示、D3が検査したBrowser request | Cookieの改ざん、CSRF検査を通らない状態変更、失効・期限切れ・復元前Session |
| OAuth Provider → D1 | 許可されたcallback routeへ届いたProvider response | 許可外callback、State不一致、期限切れ・消費済みState、不要なRepository Scope |
| D1 → D2 | D0で定義したState transactionとUser識別結果 | D1によるSession persistence、D2によるOAuth Route、未検証Provider responseからのSession発行 |
| D1／D2／D3 → Audit／Log | 固定理由Code、既存のCorrelation、必要最小限の安全なmetadata | State、Session material、Cookie、OAuth Token、Credential、Provider response、callback queryの値 |

Project認可はApplication Sessionの発行時だけで完了させない。
Control Serverは各操作でUserのSession、対象ProjectのMembership、Role／Permissionを再確認する。
RoleまたはPermissionの変更は、IP-02とAction Matrixの契約に従って新しい操作の拒否、継続、停止を判定し、Application Session全体を一律に失効させない。

## OAuth Stateの契約

### 生成と保存

OAuth start routeは、D2のState lifecycleへ生成を依頼する。
D2は予測困難なopaque Stateを一回のLogin transactionごとに生成し、照合用digestとbindingを保存する。
D1はStateを独自に保存したり、Application SessionのCookieへ混在させたりしない。

Server側のState recordは、少なくとも次の論理情報を持つ。

- Providerの識別子
- 許可されたcallback routeの識別子
- Login transactionとのbinding
- HMAC用途とdigest version
- 発行時の復元世代
- 発行時刻と短期有効性を判定する期限情報
- 未消費、消費済み、失効の状態

State recordの具体的なTable名、Column名、Index、PackageはD2の範囲で決める。
HMAC digestのKey materialはServer側のSecret設定で管理し、値をRepository、Database、Log、Local Runnerへ保存または送信しない。

### Callback bindingとone-time consume

D1のcallback routeは、Provider、callback route、State、Provider responseを受け取り、Stateの検証とconsumeをD2へ依頼する。
D2はServer時刻と現在の復元世代を使い、保存済みbindingとcallbackの内容を比較する。
Clientが指定したredirect先、Project ID、User ID、期限はbindingや認可の根拠にしない。

既知のStateについて、未消費、期限内、復元世代一致、callback binding一致の判定とconsumeを一つの原子的な操作として扱う。
同じStateを同時に受け取った場合も、consumeに成功するcallbackは一つだけとする。
consumeに成功したStateは、Provider responseの検証またはIdentity統合が後で失敗しても再利用させない。
再Loginが必要な場合は、新しいStateを生成する。

Stateが有効と判定されるまで、D1はProviderの認可Codeを交換せず、User upsertやApplication Session発行を開始しない。

### 失敗契約

次の失敗は、Browserへ同じ認証失敗結果を返し、User、Project、Provider、Stateの存在を区別できる情報を表示しない。
期限切れ、replay、tamperを含むStateの検証失敗は、詳細を返さずLoginをやり直す固定認証失敗とする。

| 失敗 | Server側の処理 | Browserへの結果 |
| --- | --- | --- |
| Stateの欠落、形式不正、unknown digest | Stateをconsumeせず、認証処理を停止する | 固定の認証失敗 |
| Providerまたはcallback bindingの不一致 | 認証処理を停止する。既知の未消費Stateは再利用させない | 固定の認証失敗 |
| 期限切れ、復元世代不一致、tamper | Stateを失効扱いにし、UserとSessionを作らない | 詳細を返さず、Loginをやり直す固定認証失敗 |
| 消費済みStateのreplay | 状態を変更せず、再送による副作用を作らない | 詳細を返さず、Loginをやり直す固定認証失敗 |
| Provider response、認可Code、Identityの検証失敗 | User upsertとSession発行を行わない | 固定の認証失敗 |
| callback routeがallowlist外 | Provider responseを処理せず、redirect先を受け入れない | 固定の認証失敗 |

内部の拒否理由は、既存のStructured LogとCorrelation契約に従う固定Reason Codeだけで記録する。
State、認可Code、Provider response、callback query、Cookie、Token、Credential、Userが存在するかどうかをLogへ出さない。
Redactionまたは安全なError変換に失敗した場合は、入力を含むLogとErrorを破棄し、認証処理を安全な失敗へ倒す。

### Stateの期限値

StateのTTLは5分とする。
D2はServer clockの`now`と`expiresAt`を比較し、`now >= expiresAt`でStateを失効扱いにする。
Clock skewは0秒とし、Client端末の時計を期限判定へ使わない。
期限切れ、replay、tamperの詳細はBrowserへ返さず、Loginをやり直す固定認証失敗へ倒す。

## Digestと鍵の運用

HMAC digestは、環境と用途ごとに分離したKeyで生成し、digestと一緒にversionを保存する。
OAuth State用のKeyとApplication Session用のKeyは共有しない。
開発、検証、本番の環境間でもKeyを共有しない。

通常の鍵更新では新しいversionを発行し、新しいStateとSession materialへ適用する。
通常の鍵更新だけを理由に、既存のStateまたはSessionを一斉に失効させない。
既存materialは、そのStateまたはSessionのlifecycleが許す間だけ、保存されたversionで検証する。

緊急時の失効では、対象の環境、用途、Key versionを失効対象として扱う。
失効対象のdigestを使うStateは固定認証失敗へ倒し、Loginをやり直す。
失効対象のdigestを使うApplication Sessionは認証済みとして扱わず、D3がCookieをclearして再Loginを要求する。
緊急時の失効は通常の鍵更新と異なり、対象versionの既存materialにも適用する。

HMAC Keyの値は記録しない。
Secret設定の配置、保管期間、復旧手順などの運用値は、対象環境のDeploy Gateで決める。

## Application Sessionの契約

### Issue

D1はProvider responseからGitHubの数値Identityを検証し、既存Userへ一意に対応付ける。
本人識別に必要なProvider情報を取得した後、D1はOAuth Tokenを破棄し、D2へApplication Sessionのissueを依頼する。
Session発行が成功するまで、D1はBrowserへ認証済み状態を返さない。

D2のserver-side Session recordは、少なくとも次の論理情報を持つ。

- 環境と用途を分離したversioned HMAC digest
- User ID
- 発行時の復元世代
- Sessionのlifecycle状態
- 発行、idle更新、失効の時刻情報
- idle expiryとabsolute expiryの判定情報
- rotationと同時実行を判定するversion

ServerはSession materialそのものを保存せず、Browserへ渡す値をSession Cookieへ載せる処理はD3へ委ねる。
Session recordの具体的なTable名、Column名、Index、Session method、認証PackageはD2の範囲で決める。
HMAC用途とdigest versionをSession recordから解決できるようにし、未承認のKeyを推測して検証しない。

### Refreshとrotation

D2はLoginまたは認証境界の変更時に新しいSession materialを発行し、旧materialを原子的に失効させる。
rotation後の旧materialは、同じUserに対する再送であっても受け付けない。
通常の認証済みRequestではSession materialをrotationしない。
通常のユーザー操作Requestはidle expiryの更新対象になるが、focus、background polling、同等の自動Requestはidle更新の根拠にしない。
Loginまたは認証境界の変更後に、古いSession materialを使い続ける実装は採用しない。

idle expiryは30分、60分、120分からServer運用者が選択する。
設定がない場合のdefaultは60分とする。
Sessionは、最後のユーザー操作Requestから選択したidle時間、または発行から24時間のabsolute expiryのいずれか先に到達した時点で失効する。
absolute expiryはSession発行から24時間とし、idle更新で延長しない。
ユーザー向けのSession延長UIは提供しない。

### Expiry、logout、revocation

期限切れSession、logout済みSession、明示的にrevocationされたSession、rotation前のSessionは認証済みとして扱わない。
期限切れまたは失効の判定はProject Scope確認より先に行い、Projectの存在やMembershipを推測できる応答を返さない。

D3のlogout routeはD2へSession revocationを依頼した後、BrowserのCookieをclearする。
Sessionが存在しない、期限切れ、または既に失効している場合も、logoutの応答は同じ安全な結果とし、Cookie clearを試みる。
Logoutは同じRequestの再送で新しいSessionや副作用を作らない。

Account境界の変更や明示的なSecurity revocationは、対象Sessionを失効させる。
Projectからの離脱やRole、Permissionの変更は、対象Projectの再認可と実行中処理の安全停止を通じて扱う。
これらの変更だけを理由に、他Projectへの権限を持つApplication Session全体を一律に失効させない。

### Restore後の失効境界

Session recordは発行時の復元世代へ固定する。
Control ServerがBackupから復元して現在世代を更新した後、旧世代のSessionをすべて失効扱いにする。
D2はSessionの照合時に現在の復元世代との一致を検査し、旧世代のSessionを受け付けない。

D3は旧世代Sessionを検出したResponseでCookieをclearし、Browser利用者へ再Loginを要求する。
復元前Sessionを現在世代へ自動的に付け替えない。
復元前のOAuth Stateも同じ復元世代の比較でcallbackを拒否する。

## Provider設定とOAuth Token

初期ReleaseのProviderはGitHub Loginに限定し、Repository Scopeを要求しない。
GitHub Loginは数値Identityの本人確認に使い、RepositoryアクセスやGit認証情報をControl Serverへ持ち込まない。

ProviderのClient設定とGitHub Credentialは、VPS上のControl Server専用Secret設定で環境ごとに管理する。
GitHub CredentialをRepository、Database、Log、Local Runnerへ保存または送信しない。
Secretの値は本ADR、Repository、Database、Log、Test fixtureへ記録しない。

各環境のcallback URIは一つに固定し、ProviderとServer側で同じ一つのcallback routeをallowlist化する。
Clientがredirect URIやreturn先を入力してallowlistを拡張する経路を作らない。
実際の公開Domainとcallback URIは未確定であり、デプロイ時の環境設定へ残す。
Domain取得とcallback設定はデプロイ前Gateで確定し、D1は実値を推測して実装やTest fixtureへ記録しない。

D1はProviderの認可Codeから本人識別に必要な情報を取得した直後にOAuth Tokenを破棄する。
TokenをSession、User、Audit、Error、Log、Artifact、Test fixtureへ保存しない。
Provider responseのraw bodyも保存せず、D1のTestはSecretを含まない合成Fixtureで再現する。

## Browser CookieとCSRF

D3はD2のSession契約をBrowserへ接続する。
Application Session CookieにはopaqueなSession materialだけを載せ、User情報、Project情報、Provider response、OAuth Tokenを載せない。
Cookie名は`__awop_session`とする。

D3はDomain属性を付けないhost-only Cookieを使い、Pathを`/`、HttpOnly、SameSiteを`Lax`とする。
本番環境ではSecureを付ける。
将来Domain属性が必要になった場合だけ、別の承認を得て追加する。
CookieのexpiryはServer側のidle expiryとabsolute expiryを越えないようにし、具体的な表現はD3がSession契約へ合わせる。
Cookie値をError、Log、Test fixture、URLへ複製しない。

D3は状態変更RequestでCSRF tokenとOrigin検査を両方必須にし、どちらか一方がmissing、invalid、cross-originの場合は副作用なしで拒否する。
CSRFはDouble Submit Cookie方式とし、Session Cookieとは別の非HttpOnly Cookieへtokenを載せ、Browserが同じtokenを`X-CSRF-Token` Headerで送る。ServerはCookie値とHeader値を比較してからOriginを検査する。
CSRF Cookie名は`__awop_csrf`とする。TokenはServerの暗号学的乱数32バイトをbase64url化して生成し、Sessionのissueまたはrotationごとに新しくする。TokenはDatabaseへ保存せず、Session materialやHMAC KeyをTokenとして兼用しない。
許可Originは既存の`APP_BASE_URL`を`readHttpOrigin`で正規化した単一のOriginとし、D3へ`allowedOrigin`として注入する。D3は`process.env`を直接読まず、公開Domainの実値はデプロイ前Gateで確定する。

Logoutは`POST /api/auth/logout`で受け付け、CSRFとOriginの検査を通過した後にD2へSession失効を依頼する。失効成功または既に無効なSessionの場合は、空の`204 No Content`を返し、`__awop_session`と`__awop_csrf`をclearする。Logoutの成功・無効状態をBrowserへ詳細に区別して返さない。
CSRF拒否時はD2の失効処理を呼ばず、`__awop_session`と`__awop_csrf`をclearせず、固定の拒否Responseを返す。TokenやCookie値をLogへ記録しない。
CSRF tokenのmissing、invalid、Cookie／Header mismatch、許可Origin不一致の拒否Responseは、すべてHTTP `403 Forbidden`とし、Bodyを`{"error":"AUTH_CSRF_REJECTED"}`に固定する。拒否理由、入力値、Cookie、Token、Originの有無をResponseで区別しない。
D2 store障害時は固定の`503 Service Unavailable`を返し、Logout成功として扱わず、`__awop_session`と`__awop_csrf`をclearしない。D2が失効成功または既に無効なSessionを確認できた場合だけ、Logout成功として`204 No Content`と両Cookieのclearを返す。
OAuth Stateの生成、保存、consume、callback検証はD1またはD2のOAuth transaction境界に属し、D3のSession Cookie責務へ移さない。

## D1、D2、D3の責務境界

| Ticket | 所有する責務 | 所有しない責務 |
| --- | --- | --- |
| D2 | Application Sessionのissue、refresh、rotation、expiry、logoutに対応するrevocation、restore世代検査、server-side OAuth State persistence | OAuth Route、Provider response検証、GitHub API、Browser Cookie serialization、CSRF、Project認可 |
| D3 | Application Session Cookieのserialization、Cookie属性、clear、CSRF、logout route、表示名のfallback | Session persistence、Session lifecycle、OAuth State、OAuth start／callback、GitHub Identity |
| D1 | OAuth start／callback route、Provider設定接続、callback allowlist検査、State transportの呼出し、GitHub数値Identity、OAuth Token disposal、D2／D3統合 | Application Session persistence、server-side State persistence、Session Cookie serialization、CSRF、Project／Repository認可 |

D2、D3、D1は、他TicketのWrite ScopeにあるPathを変更しない。
D3のBrowser RouteへServer側の認証依存を渡すため、Next.jsのNode起動境界には
認証Server Runtime ownerを置く。これはAWOP全体のTask／Workerオーケストレーションではなく、
認証Server Processの起動・共有依存・終了処理だけを所有するComposition Rootである。
標準のNext.js起動経路を維持し、起動時の`register()`境界からownerを初期化する。
ownerはProcessごとに長寿命の`PrismaClient`を一つ所有し、外部から注入された
`HmacKeyResolver`、HMAC environment、`APP_BASE_URL`、Secure flagを
`createAuthServerProvider`へ渡す。Logout Routeへ公開するのはproviderの
`revoke`、正規化済み`allowedOrigin`、`secure`だけとし、Prisma、Secret、process.envを渡さない。
RequestごとのPrisma生成、Route内のSecret取得、未承認のglobal singleton、custom serverは採用しない。
Secretの具体的な供給元・環境変数名・Key形式はDeploy Gateに残し、ownerへ固定値を埋め込まない。
D1はD2のStateとSession契約を呼び出し、D3のBrowser boundaryへSession発行結果を渡す。
D3はD1のOAuth Routeを所有せず、D2のSession lifecycleを複製しない。

後続TicketのWrite Scopeは次のとおりである。

| Ticket | Write Scope | 条件 |
| --- | --- | --- |
| D2 | `src/auth/application-session.ts`、`tests/unit/application-session.test.ts`、`tests/integration/application-session.test.ts`。server-side Application Sessionを採用した場合だけ、`src/auth/application-session-store.ts`、`prisma/schema.prisma`、承認済みの一つのAuth Session Migrationを追加する。server-side OAuth Stateを採用した場合だけ、`src/auth/oauth-state-store.ts`とState persistenceに必要な最小Schema／Migrationを追加する | 採用組合せではSessionとStateのpersistenceをD2が所有する |
| D3 | `src/auth/session-cookie.ts`、`src/auth/csrf.ts`、`src/auth/display-name.ts`、`src/auth/server-bootstrap.ts`、`src/auth/server-runtime-owner.ts`、`src/instrumentation.ts`、`src/app/api/auth/logout/route.ts`、`tests/unit/auth-browser-boundary.test.ts`、`tests/unit/auth-server-bootstrap.test.ts`、`tests/unit/auth-server-runtime-owner.test.ts`、`tests/integration/auth-security.test.ts` | Application SessionのCookie、CSRF、logout、表示名、および認証Server Processの起動・共有依存・終了境界だけを所有する。Runtime ownerはSession persistenceやSecret形式を所有しない |
| D1 | `src/app/api/auth/github/start/route.ts`、`src/app/api/auth/github/callback/route.ts`、`src/auth/github-oauth.ts`、`tests/unit/github-oauth.test.ts`、`tests/integration/github-oauth.test.ts` | OAuth Route、Provider response、Identity、Token disposalを所有する。cookie-backed Stateを選ぶ場合だけ、State transportをこのOAuth scope内へ置く |

D2のpersistence PathをD1またはD3が変更しない。
D3のCookie、CSRF、logout PathをD1またはD2が変更しない。
D1のOAuth RouteとProvider moduleをD2またはD3が変更しない。
各TicketのTestは自分のWrite Scopeを検証し、他TicketのTest fixtureやSchemaを複製しない。

## 保存方式の4組合せ

D0は次の4組合せを比較対象として記録し、採用組合せを一つに固定する。

| OAuth State | Application Session | D2の条件付きpersistence | D3の責務 | D1の責務 | D0の扱い |
| --- | --- | --- | --- | --- | --- |
| server-side | server-side | StateとSessionの必要最小限だけをD2が所有する | Session Cookie、CSRF、logout、表示名 | D2のState consume、Provider response、Identity、Token disposal、Session issueの接続 | **採用**。このADRのlifecycle契約を適用する |
| server-side | cookie-backed | StateだけをD2が所有する。Session用Schema、Migration、storeを先行追加しない | Cookie-backed Sessionのtransport、CSRF、logout | D2のState consume、Provider response、Identity、Token disposal。Session Cookieのserializationを複製しない | 比較対象。採用にはSessionのrevocationとrestore fenceを満たす別の承認済みServer authorityが必要 |
| cookie-backed | server-side | SessionだけをD2が所有する。State用Schema、Migration、storeを追加しない | Server-side Session Cookie、CSRF、logout | OAuth scope内のState生成、transport、callback検証、Provider response、Identity、Token disposal | 比較対象。State transportはD3へ移さず、D1がOAuth scope内に閉じる |
| cookie-backed | cookie-backed | D2はStateまたはSessionのpersistenceを追加しない | Application Session Cookie、CSRF、logout | OAuth scope内のState transport、Provider response、Identity、Token disposal | 比較対象。両方のrevocationとrestore fenceを別の承認済みServer authorityで満たせない限り採用しない |

cookie-backed Stateを選ぶ場合でも、D1はState用CookieをApplication Session Cookieと分け、D3のSession Cookie責務を拡張しない。
cookie-backed Application Sessionを選ぶ場合でも、D2は未承認のpersistence Schema、Migration、storeを先行追加しない。
採用組合せを変更するときは、本ADRを改訂してから後続Ticketを開始する。

## 親ACと後続TicketのCoverage

| Coverage | 本ADRの契約 | 実装とTestのOwner |
| --- | --- | --- |
| AWOP-02-01のOAuth start／callback、State、失敗処理 | State生成、binding、短期有効性、one-time consume、replay／tamper／expiryの安全なfailure contract | D1がRouteとProvider responseを実装し、D2が選択されたState persistenceとconsumeを実装する |
| AWOP-02-01のGitHub数値Identity | Loginは本人識別だけに使い、Repository Scopeを要求しない | D1 |
| AWOP-02-01のOAuth Token disposal | Provider情報取得後に破棄し、Serverの保存Data、Error、Log、Fixtureへ残さない | D1 |
| AWOP-02-01のApplication Session | issue、refresh、rotation、expiry、logout、revocation、restore後失効 | D2 |
| AWOP-02-01のSession Cookie、CSRF | Session materialだけをCookieへ載せ、状態変更RequestをCSRF境界で保護する | D3 |
| AWOP-02-01の表示名fallback | `displayName`を優先し、未設定時だけ`githubAccountName`を使う | D3 |
| AC-20、20.1共通安全確認 | Project Scope、旧Session拒否、秘密情報redaction、再送時の副作用なし | D1、D2、D3が各Write ScopeのUnit／Integration Testで分担する |

親Ticketと要件の参照は次のとおりである。

- `requirements/02-project-access.md` 4.2: GitHub OAuth、数値Identity、OAuth Token破棄、Application Session、Session再利用拒否
- `requirements/09-interface-and-artifacts.md` 15.1: Browser Session CookieとControl Serverの内部API
- `requirements/09-interface-and-artifacts.md` 15.3: GitHub LoginとRepositoryアクセスの分離
- `requirements/10-deployment-and-quality.md` 18.3: Restore後のBrowser Session失効と再Login
- `implementation-tasks/02-project-access/tickets/AWOP-02-01.md`: 親の対象、AC、D0→D2→D3→D1の依存順
- `implementation-tasks/02-project-access/tickets/AWOP-02-01-D2-application-session.md`: 条件付きSession／State persistenceとSession lifecycle
- `implementation-tasks/02-project-access/tickets/AWOP-02-01-D3-browser-session-security.md`: Cookie、CSRF、logout、表示名
- `implementation-tasks/02-project-access/tickets/AWOP-02-01-D1-github-oauth-identity.md`: OAuth Route、Identity、Token disposal、D2／D3統合

## 未決定事項と次のGate

State TTL、Session lifecycle、Cookie属性、CSRFの必須条件、Providerの管理境界、HMAC digestの形式とKey失効範囲はCoordinatorのHuman Gateで確定した。
本番環境に依存する実値と運用手順だけを未決定として残す。

| 未決定事項 | Owner | 次のGate |
| --- | --- | --- |
| 公開Domain、各環境の固定callback URIの実値、GitHub CredentialのSecret設定手順とrotation手順 | D1、Coordinator、Deploy担当 | デプロイ前にDomain取得、環境設定、GitHub側allowlistを確定する。実値は本ADRへ記録しない |
| 許可Originの本番実値（`APP_BASE_URL`） | D3、Coordinator、Deploy担当 | Domain取得後に環境設定とBrowser Testで確定する。Originの実値は本ADRへ記録しない |
| HMAC KeyのSecret設定、保持期間、通常更新の運用手順、緊急失効の連絡手順 | D1、D2、D3、Security担当、Deploy担当 | 実環境のSecret運用Gateで確定する。Key materialは本ADRへ記録しない |
| 外部Health監視サービス、メール通知のProvider・送信元・宛先・Credential設定 | Coordinator、Deploy担当、運用担当 | 外部監視が`/api/health`の異常を検知し、Rotation／Deploy後のHealthまたは認証スモークテスト失敗をメールで運用者へ通知する経路を確定する。Credential、送信元、宛先、Providerの実値は本ADRへ記録しない |
| `configureAuthServerRuntimeOwner`へownerを供給する承認済みProcess／Deploy caller | D3、Coordinator、Deploy担当 | Next.jsの`register()`実行前に注入する経路を確定する。Secret値、環境変数名、Key形式は本ADRへ記録しない |
| Server終了時にownerの`stop()`を呼ぶ運用経路 | D3、Coordinator、Deploy担当 | 実Processのshutdown運用でdisconnect呼出しを確定する。custom serverやLocal Runnerへ責務を移さない |

未決定事項の値を、要件にない数字、Secret、Credential、Token、Cookie値で補わない。
B-01〜B-08の未承認値と同様に、承認前の候補や実測値を最終決定値として扱わない。

### Human Gate follow-up (2026-08-26)

本番SecretはVPS上のsystemd Credential機構からProcess起動時に注入する。環境変数へ機密値を展開せず、Repository、Database、Log、Cookie、Sessionへ保存しない。Database接続情報、GitHub Client Secret、OAuth State用HMAC Key、Application Session用HMAC Keyは用途ごとにCredentialを分離する。具体的なCredential ID、格納形式、Key material、環境ごとの実値はDeploy Gateで確定し、本ADRへ記録しない。

OAuth State用HMAC KeyとApplication Session用HMAC Keyの初期生成およびRotation時の新規生成は、VPS側のOSが提供する暗号学的に安全な乱数生成機構でServer運用者が行う。アプリケーションはKeyを生成せず、生成済みのKeyをsystemd Credentialから受け取って使用する。Key materialはBrowser、Repository、Database、Logへ出力しない。

HMAC CredentialはOAuth State用とApplication Session用でそれぞれ一つのversioned bundleとして管理する。各bundleは現行versionと、通常Rotation後24時間だけ検証に使用する旧versionを保持し、`HmacKeyResolver`がnamespaceごとのcurrent versionと検証可能versionを解決する。Rotationでは対象用途のbundleだけを更新し、具体的なCredential ID、格納形式、Key materialはDeploy Gateで確定する。

HMAC Keyの通常Rotationはアプリケーションによる自動処理にせず、Server運用者が必要時に明示的に実施する。新しいKey versionを登録して以後の新規State／Sessionへ適用し、旧versionはKey更新後24時間、既存値を検証するために保持する。通常Rotationだけで全ユーザーを失効させず、漏えい等の緊急時だけ対象versionを即時失効する。定期Rotationの周期と具体的な作業手順は、実環境のSecret運用Gateで別途確定する。

Rotationの反映前に現行Processの`/api/health`がHTTP 200であることを確認する。その後に対象bundleを更新してsystemdからProcessを再起動し、再起動後も`/api/health`がHTTP 200であることと認証スモークテストの成功を確認する。`/api/health`はHMAC Keyの読み込み自体を証明するEndpointではないため、Health確認だけでRotation成功とは判定しない。

通常Rotationで再起動後のHealthまたは認証スモークテストが失敗した場合は、新versionを有効化済みと扱わず、直前のbundleへ戻してProcessを再起動する。復旧後にHealthと認証スモークテストを再確認し、原因と結果をDeploy Logへ記録する。Key materialやCredential値は記録しない。

Rotation／Deploy後のHealthまたは認証スモークテストの失敗は、systemd journalとDeploy Logへの記録だけで終わらせず、承認済みの外部通知経路で運用者へ通知する。外部Health監視は公開された`/api/health`を独立に確認し、HTTP 200以外または応答不能を通知する。通知サービス、送信先、通知Credential、監視条件の具体値はDeploy Gateで確定し、アプリケーションのHealth ResponseへSecretやHMAC状態を含めない。

外部通知の経路はメールとする。メールのProvider、送信元、宛先、通知Credential、再送・抑制条件はDeploy Gateで確定し、メール本文にもKey material、Credential、Cookie、Token、Session material、個人情報を含めない。

メール通知は異常発生時と復旧時の両方に送信する。対象は外部Health監視の異常／復旧、Rotation／Deploy後のHealthまたは認証スモークテストの失敗／復旧、および緊急失効処理の失敗／復旧とする。通知には環境、検知種別、発生または復旧時刻、固定の安全なFailure Code、DeployまたはOperationの識別子だけを含め、入力値や秘密情報を含めない。

## 変更範囲と影響

本ADRが追加する製品Artifactは認証境界の決定記録だけである。
本Taskでは製品Code、Schema、Migration、Package、Route Handler、UI、Ticket状態、README、`EXECUTION_ORDER.md`を変更しない。

D2は採用したserver-side Stateとserver-side Application Sessionに必要なpersistenceだけを後続Taskで実装する。
D3はBrowser Cookie、CSRF、Logout Route、表示名、および認証Server Runtime ownerを実装し、D1はOAuth RouteとIdentity統合を実装する。
この分割により、StateとSessionの保存方式、OAuth Route、Browser Cookie、Project認可の責務を一つの実装へ重ねない。

## 参照

- `decisions/0001-repository-and-process-boundaries.md`: Control ServerとBrowser、Local RunnerのProcess境界
- `decisions/0002-database-table-definitions.md`: User、Restore Generation、秘密情報を保存しない初期Schema境界
- `decisions/0003-local-runner-safety-boundary.md`: Local RunnerへCredentialを渡さない安全境界
- `decisions/0004-correlation-transport-contract.md`: Correlation、Structured Log、redactionの共有契約
- `implementation-tasks/summaries/tickets/01-system-boundary/AWOP-01-02/`: 依存するTicket分解と共通基盤の引継ぎ
- `implementation-tasks/summaries/tickets/01-system-boundary/AWOP-01-06/`: Structured Log、Correlation、redactionの引継ぎ
- `implementation-tasks/summaries/tickets/02-project-access/AWOP-02-01/`: 親Ticket分解、保存方式境界、Traceabilityの引継ぎ
