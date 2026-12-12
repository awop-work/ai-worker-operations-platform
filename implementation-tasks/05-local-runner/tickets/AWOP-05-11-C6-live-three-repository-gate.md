# AWOP-05-11-C6: 実DB・HTTPS・Installed Runner統合Gate

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-control-plane`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.3、8.4、8.6、8.7、[09 Interface and Artifacts](../../../requirements/09-interface-and-artifacts.md) 節15.1
- 対応AC：AC-07、AC-08、AC-18、AC-21
- 依存：AWOP-05-11-C0〜C5、AWOP-05-11-C3-R1。C4／C5の固定Protocol PackageとRunner配布物を入力とする
- Environment Profile：`none`。実`awop_test`とloopback listenerの実行はCoordinatorが安全なローカル環境で補完する

## 目的

親AWOP-05-11の残る受入条件を、専用`awop_test`、実loopback TCP/TLS、Control Planeの実Route、インストール済みmacOS Runner Hostを通して再現可能な統合Testで証明する。

## attempt-36時点のGate（後続の再開判断は末尾に記録）

FixtureのRepository Binding Rootを`realpath`へ正規化した。Workerはsymlink経由Rootの局所回帰を修正前失敗・修正後成功で確認し、対象局所Testは20 pass／0 fail／必須ライブCase 1 skip、Typecheck・Test Build・Lintが成功した。Coordinatorは同じ局所署名済みRunner・専用`awop_test`・実loopback TLSで対象ライブ1ケースだけを再実行し、0 pass／1 fail／skip 0。Taskは`DISABLED`・`os-boundary-unavailable`・`started=no`、Journalは`FAILED`・Result Object、Worktreeは`created`、Repository Bindingは`matching`だった。先の`UNKNOWN`／`result:null`はFixtureのPath不一致で解消し、残る停止はRunnerのOS実行境界不足と切り分けた。

[ADR 0003](../../../decisions/0003-local-runner-safety-boundary.md)の「Coordinator承認済み決定」は、現在のMacでOS隔離方式を採用せず、適用不能なRunnerを`DISABLED`に保つと定める。installed serviceの既定`boundaryOptions`は空である。実証済みのmacOS OS境界方式またはHostと採用判断がないままTaskを開始させない。実境界とchild継承のEvidenceが揃い、採用可否を再評価できるまで本Ticketの実Task開始・Heartbeat・正常Result条件は前提待ちとする。既存のfail-closed条件やTest期待値は緩めない。

本Ticketの実Taskは、合成Worktree内のRepository Command一件とし、外部通信は既定拒否に固定する。AI Providerの許可先通信と全対応OS／権限行列はこのCaseの入力ではないため、本Ticketを待たせる条件にはしない。現在の試験ホストでFile／Credential／子孫継承、実行に必要なResourceと停止・共有解除が成立するまでTaskは開始させない。通常の製品RunnerやAI_CLI Taskの`DISABLED`は維持し、C6のpassを一般提供の解除Evidenceへ流用しない。局所修正後は対象ライブCaseを先に実行し、最終Snapshotで残る拒否・再接続Caseを確認する。

## Write Scope

- `tests/integration/awop-05-11-c6-live-transport.test.ts`（新規）
- `tests/integration/awop-05-11-c6-live-transport-fixture.ts`（必要な場合だけ新規）
- `tsconfig.control-plane-tests.json`（新Testのcompile対象追加だけ）

本番Source、Schema、Migration、Runner／Protocol Source、配布Scriptを変更しない。実装欠陥が判明した場合はTestを迂回せず、対象Repository／Scopeを明記した`partial` Reportを返す。

## 対象

- [x] C0固定Commitを参照するControl PlaneとRunner配布物を入力に、専用DBの合成FixtureだけでRunner認証・Session・Commandを準備する
- [x] 実loopback TCP/TLSを介したControl Planeの実Routeと、配布物内のnative Runner Hostの`service`経路を接続する
- [x] Session→1件claim→Task ingress→Heartbeat／Result→切断→新Sessionで再接続を、DBの永続状態とHost側の結果で確認する
- [x] 旧Session／stale Execution、重複Operation、別Project、失効Credentialの拒否と副作用なしを確認する
- [x] 専用Fixtureの作成・片付け、有限timeout、秘密値・Raw Log・ローカル絶対PathのEvidence非掲載を守る

## 対象外

- AWOP-12-05のmacOS Network制御を使う障害試験、署名・notarization、DMG／PKG、公開・本番接続
- In-process `fetch`やRoute Handler直接呼出しだけによる代替、実装の再設計、他Repositoryへの無断書込み

## 受け入れ条件

- [x] 実`awop_test`、実TLS listener、実Control Plane Route、配布物のRunner Hostを通すTestが1件以上passし、必須ケースのskipは0である
- [x] DB上でclaimの一意性、Heartbeat／Result、切断・新Session、stale／duplicate／越境拒否を確認できる
- [x] Runnerが有効な試験設定で`production-wire-unavailable`にならず、不足設定ではTask開始前にfail closedとなる
- [x] 専用DB以外への書込み、本番Credential使用、秘密値・ローカル絶対PathのCommit／外部向けEvidence掲載がない

## 検証

- [x] 専用`awop_test`で統合Testを実行し、pass／fail／skipを記録する
- [x] C0固定Commit、両Consumerのpackage／lockfile、配布物内Protocolの一致を確認する
- [x] `npm run typecheck:control-plane-tests`、対象Test、`git diff --check`

切り分け中は変更した分類・Fixtureの対象Testと型検査を先に行う。CoordinatorはReportと実差分を確認し、同じSnapshotで新しい観測が得られない場合は実DB・TLS・Installed Runner Gateを繰り返さない。実機でしか得られない固定分類を追加した場合に対象ライブCaseを実行し、最終受入では必須Caseのpass・skip 0と全ACを確認する。

R10のRunner接続が未成立の間は、既知の失敗へ到達するだけのC6全体Gateを再実行しない。R10の対象実Guest Caseが通った後、C6はまず実Task／Result／Heartbeatの対象ライブCaseを確認する。そこで未解決の原因がなくなった最終Snapshotで、既存の拒否・再接続Caseを含むC6必須Gateを一度確認する。R4／R5の受入には同じC6 SnapshotのResult受理・DB一意性Evidenceを再利用し、子Ticketごとに同じ実DB／TLS Gateを別々に走らせない。

## Coordinator Gate（2026-09-24）

C1の専用DB Testは配送層を直接呼び、C2のHTTPS Testは`https.Server`の`request` eventをin-processで呼び出してTCP/TLS listenerを開かない。C3もRoute Handlerを直接呼ぶ。C0〜C5だけでは親の実3 Repository統合Gateを証明できないため、本Ticketへ分離した。C4／C5の固定依存検証と配布物確認が完了してからREADYにする。既存の未Commit差分は保持し、本Ticketは新Testとcompile登録だけを所有する。

C5受入済みの未署名配布物は仕様Repository相対`implementation-tasks/acceptance-artifacts/AWOP-05-11/awop-runner-awop-05-11-c5-attempt-03/`にGit対象外で保持する。Worker開始前に実体とZIP SHA-256 `3c548fbf58184dab875506af9d476dbbbc2936e9fa737aa7ec00b2734609c141`を再確認する。C6受入までは削除しない。

既存Worker Hostの`local-test-db` profileは環境変数sourceがなく実行前に停止した履歴がある。`none`でTestを実装・型検査し、DB resetと実loopback TCP/TLSを要する実行はCoordinatorが専用Docker `awop_test`と承認済みローカル環境で行う。Mock成功や必須Testのskipを受入Evidenceにしない。

attempt-01はTypecheck／Lint成功、ライブ実行未実施の`partial`として回収した。実行前レビューで、試験用file Keychainを既定／検索リストへ設定してもRunner native bridgeのData Protection Keychainは隔離できず、元のユーザー設定も復元されないことを確認した。またTLS listener内からRoute Handlerを手動呼出しする構成はNext.jsの実起動経路を通さない。安全なCredential隔離・片付けと実Control Plane Routeの証明をattempt-02へ戻し、修正前のライブ実行はしない。

attempt-02は合成Credentialの対象限定cleanupとNext.js production server経由のTLS構成へ修正した。Coordinatorの専用`awop_test`ライブ実行は1件fail／skip 0で、Runner起動前のRoute ready判定に失敗した。Production ownerが`DATABASE_URL`を直接読まず`AWOP_DATABASE_URL_CREDENTIAL`で指定したファイルを要求するのに対し、Fixtureは前者だけを渡している。実HTTP statusを確認し、専用Schema URLの一時Credentialファイルと設定をattempt-03で修正する。Test成功まではC6と親を受け入れない。

attempt-03で専用Schema URLをmode 0600の一時Credentialファイルへ移し、Next.jsのRoute ready判定は通過した。Coordinatorのライブ再実行は1件fail／skip 0で、配布Runnerの登録がSession確立前に失敗した。native Keychain bridgeの存在しない合成IDに対するread-only照会は`not-found`だったが、登録失敗の境界はまだ未確定。attempt-04で秘密値を出さない固定code／HTTP status／exit分類を用いて切り分ける。C6は`IN_PROGRESS`のまま維持する。

attempt-04のライブ再実行は1件fail／skip 0。安全な診断からTCP／TLSは成立し、登録POSTが実Control Plane RouteからHTTP 503を返した。Runner側のResponse検証、Keychain保存、登録State保存へは到達していない。attempt-05でProduction owner／Route composition未構成と、合成Pairing Codeの登録処理失敗を切り分ける。製品Sourceの欠陥ならC6 Testを迂回せず非重複ScopeのFollow-upへ分ける。

attempt-05のライブ再実行は1件fail／skip 0。無効Pairing Codeの拒否Probeも実TCP／TLS・Next.js RouteからHTTP 503となり、専用SchemaのPairingは`PENDING`、当該OwnerのRunner／Credential／Session件数はすべて0のままだった。有効Code固有・Runner Keychain側の失敗ではない。attempt-06でProduction起動前提のFixture不足か、Next.js instrumentation／Route compositionの製品欠陥かを特定する。原因確定までC6と親は`IN_PROGRESS`を維持する。

attempt-06はFixtureの明示的なProduction bootstrap前提を確認し、診断codeを固定化して`partial`回収した。Next.js production bundleではinstrumentation entryとRunner Route entryが別module IDの`configuredOwner`を持つ。C6のWrite Scope外である製品修正を[AWOP-05-11-C6-R1](./AWOP-05-11-C6-R1-production-owner-route-bridge.md)へ分離した。attempt-06は診断だけの変更なので同じ実TLS／DB Gateを再実行していない。C6の最終受入はC6-R1修正後の実Route確認と全統合Testのpass・skip0を要求する。

C6-R1のattempt-01／02後にもCoordinatorの実Route GateはHTTP 503、1件fail・skip0、DB副作用なし、TCP／TLS成立だった。C6の次attemptではTest専用Scope内でNext serverの起動・instrumentation・Route処理の失敗境界を、Raw Logや秘密値を出さない固定codeで判別する。製品SourceはC6で変更せず、原因をC6-R1へ引き継ぐ。

attempt-07はfixtureだけにinstrumentation register／Owner状態の固定code診断を加え、局所Typecheck、Lint、preload構文確認を通して`partial`で回収した。CoordinatorのライブGateは0 pass／1 fail／0 skip。Next.jsは期待するloopback portでReadyになったが、Route readiness用のGET `/api/runner/v1/register` は期待値の405ではないstatusを返し、Testは「Runner Routeを公開していない」という固定エラーで停止した。実statusは記録されておらず、POSTの無効Pairing Code ProbeとOwner診断には到達していない。

登録RouteはPOSTだけをexportするため、readiness GETへの405は正常であり、実クライアントの登録POSTとは別の確認である。C6の次attemptでは、405以外のGET statusとinstrumentation register／Owner設定状態を、固定code・数値・安全な状態値だけで記録する。Raw Log、URL、秘密値は出さず、Production Sourceは変更しない。原因確定までC6とC6-R1を`IN_PROGRESS`のまま維持する。

attempt-08はfixtureだけに数値statusとprocess owner診断を追加し、Control Plane Test buildも成功した。CoordinatorのライブGateは0 pass／1 fail／0 skip。Next.jsは期待するloopback addressでReadyになったが、readiness GET `/api/runner/v1/register` はHTTP 500だった。固定診断は`runtimeOwnerAvailable=yes`、`ownerConfigured=yes`、`instrumentationRegister=unobserved`、Runner Route依存呼出し／解決／失敗がすべて0。登録POSTとRoute依存取得には到達していない。POST専用RouteへのGETで期待される405と違うため、これをクライアントの登録Method誤りとは扱わず、サーバー側のrequest／startup経路の失敗として調査する。ただし現在の診断ではOwnerの`start()`結果と500の発生箇所は未確定。次のC6 attemptではfixtureだけでOwner startの呼出し・成否を固定状態として記録し、必要なら安全なResponse分類を加える。Raw Log・Response body・URL・秘密値は出さず、Production Sourceを変更しない。

attempt-09はfixtureだけでprocess ownerの`start()`呼出し・成否を観測できるようにし、局所Typecheck・Lint等を通して`partial`で回収した。CoordinatorのライブGateは0 pass／1 fail／0 skipで、readiness GETは再びHTTP 500。固定診断は`runtimeOwnerAvailable=yes`、`ownerConfigured=yes`、`instrumentationRegister=unobserved`、`processOwnerStartState=unobserved`、start呼出し／成功／失敗とRoute依存呼出し／成功／失敗がすべて0だった。登録POSTには到達していない。

C6-R1 attempt-02後の同じProduction Sourceでは、診断preload追加前にGET readinessを通過してPOSTのHTTP 503まで進んでいた。GETのHTTP 500はattempt-07で診断preloadを追加してから観測されているため、preloadの干渉またはreadiness時点の一時状態を切り分ける。現在の500だけを製品側の起動欠陥と確定しない。次のC6 attemptでは同じFixture／環境でpreload有無を切り替えられる最小変更を加え、CoordinatorがGET statusとPOST到達を比較する。必須Testをskipせず、Raw Log・Response body・秘密値・ローカル絶対PathはEvidenceへ出さない。C6とC6-R1は`IN_PROGRESS`を維持する。

attempt-10はfixtureだけに診断preloadのopt-outを加え、局所Typecheck・Lintを通して`partial`で回収した。CoordinatorはTest build成功後、同じProduction build・専用`awop_test`・固定C5配布物でpreloadを外したGateを実行し、0 pass／1 fail／0 skipを記録した。readiness GETは期待する405を返して登録POSTの無効Pairing Code Probeまで到達し、POSTはHTTP 503、DB副作用はなかった。preloadありではattempt-09でGETがHTTP 500だったため、その500は診断注入による再現であり、元の登録POST 503とは分けて扱う。GET 405をクライアント設定誤りとは扱わない。C6受入前には、診断preloadを標準Gateから除外した状態で必須ケースをpassさせる。製品側のPOST 503はC6-R1へ引き継ぎ、両Ticketを`IN_PROGRESS`に保つ。

C6-R1 attempt-04回収後、Coordinatorが診断preloadなしで専用`awop_test`・実loopback TLS・固定C5配布RunnerのGateを再実行した。無効Pairing CodeはHTTP 401でDB副作用なし、有効な登録POSTはHTTP 200となり、以前のPOST 503を越えた。Testは0 pass／1 fail／0 skipで、固定診断codeは`C6_REGISTER_KEYCHAIN_SAVE_FAILED`。RunnerのKeychain保存境界をC6 attempt-11で切り分ける。Fixture／環境の不足ならC6のWrite Scopeで最小修正し、Runner製品欠陥ならSourceへ直接手を入れず、必要なRepositoryと最小Scopeを`partial` Reportで返す。診断preloadを標準Gateから除外して全必須ケースを通す条件は維持する。

attempt-11は合成CredentialのData Protection Keychain書込み・読取り・値確認後の削除ProbeをFixtureへ追加し、干渉するOwner診断preloadを既定で無効にした`partial`として回収した。Workerの対象Typecheck／Lintは成功し、CoordinatorのTest buildも成功した。既定設定の専用`awop_test`・実loopback TLS・固定C5配布Runner Gateは0 pass／1 fail／0 skip。無効Pairing CodeはHTTP 401・DB副作用なし、有効な登録POSTはHTTP 200だった。`keychainWriteProbe=save-rejected`、保存項目`not-found`、登録State`missing`、State書込み`not-observed`で、固定codeは`C6_FIXTURE_KEYCHAIN_WRITE_REJECTED`。Fixture自身の書込みも拒否されるため、この結果だけでRunnerの保存実装を原因としない。次のC6 attemptではBridgeの安全な拒否分類と配布物の署名・実行前提を調べ、Fixture／ローカル環境で解消できるか判断する。製品修正が必要ならRepositoryと最小Scopeを`partial` Reportで提示し、C6は`IN_PROGRESS`に保つ。

attempt-12はBridgeの保存拒否を安全な固定codeへ分類するFixture変更を`partial`として回収した。Workerの対象Unit／Typecheck／Lint／Test buildは成功した。Coordinatorの既定設定による専用`awop_test`・実loopback TLS・固定C5配布Runner Gateは診断Unit 1 pass、必須統合Test 1 fail、skip 0。無効Pairing CodeはHTTP 401・DB副作用なし、有効な登録POSTはHTTP 200。`keychainWriteProbe=save-status-unavailable-item-missing`、Keychain項目`not-found`、登録State`missing`、State書込み`not-observed`で、固定codeは`C6_FIXTURE_KEYCHAIN_SAVE_UNAVAILABLE`だった。Bridgeの`unavailable`は詳細OS要因を示さず、署名不足を唯一の原因とは確定しない。C5固定ZIPのchecksumは一致するが、その配布物は未署名・未notarizeで署名検証も失敗する。sandbox内の照会では有効なcode signing identityが0件と表示され、Runnerのsigning identity／notary profile環境変数も設定されていなかった。署名・notarizationはC6／C5のWrite Scope外であり、この照会結果だけで証明書の不存在を確定しない。元の未署名C5配布物を保持し、署名済み入力でも拒否される場合にRunner Keychain実装のFollow-up Scopeを判断する。

利用者から証明書等が存在するとの訂正を受け、同じHostのsandbox外からKeychainを読み取り専用で再確認したところ、有効なCode Signing Identityは2件、うちDeveloper ID Applicationは1件だった。先の0件はsandbox内からの可視性差であり、C6を外部前提待ち`BLOCKED`とした判断を撤回して`IN_PROGRESS`へ戻す。固定C5 ZIPのchecksum一致を保持し、同じ配布物から隔離したローカル署名診断用Copyを作ってKeychain Gateを再確認する。Apple notarization送信は別の明示承認が必要であり、この局所診断の対象に含めない。

CoordinatorはC5固定成果の隔離Copyを既存Developer ID Application identityでAppleへ接続せず局所署名した。Node、Bridge、Runner Host、Launcher、Appの署名とBundleのdeep verifyは成功し、BridgeのTeam IDは存在する。しかしC6実Gateは診断Unit 1 pass、必須統合Test 1 fail、skip 0で、`keychainWriteProbe=save-status-unavailable-item-missing`、Keychain項目`not-found`、登録State`missing`のままだった。署名CopyのApp／Bridgeにはapplication identity／Keychain group Entitlementとembedded Profileがない。既存D3の実機Evidenceとも照合し、配布Runnerの署名・Profile境界を[AWOP-05-11-C6-R2](./AWOP-05-11-C6-R2-runner-keychain-distribution-identity.md)へ分離する。元の未署名C5配布物と局所診断Copyを保持し、C6は全必須ケースpass・skip0まで`IN_PROGRESS`に保つ。

C6-R2 attempt-03のRunner配布物はBridgeを`Contents/Resources/AWOP Keychain Bridge.app/Contents/MacOS/keychain-bridge`へ固定配置する。Coordinatorが生成・隔離署名した配布物は仕様Repository相対`implementation-tasks/acceptance-artifacts/AWOP-05-11/awop-runner-c6-r2-attempt-03/signed-local/`に保持し、Archive SHA-256は`290ef57ba7f9d326466794c65ba76bb504095a5cc57c2c57aa08b0edd01d9007`。App／Bridgeの固定Entitlement、両埋込みProfile、deep strict署名と実macOS合成Keychain itemのsave／get／delete／事後not-foundを確認した。C5配布物とのProtocol dependencyと配布Protocol packageの一致も確認した。現C6 Fixtureだけが旧Bridge Pathを参照する。次attemptはWrite Scope内のFixture固定Pathを新Bundleに合わせ、合成itemの事前不存在確認・値照合・対象限定Cleanupを維持し、局所Typecheck／Testを行う。Coordinatorがその後に専用`awop_test`・実TLS・実Route Gateを実行する。署名やApple提出をC6 Workerへ広げない。

attempt-13のFixture Path修正と対象Typecheck／Lint／局所Testを確認してReportを回収した。Workerは公証済み配布物不足を`blocked`と報告したが、本Ticketの実GateはApple公証を前提にせず、上記の局所署名済み隔離配布物を入力にできるため、正式Ticketは`IN_PROGRESS`に保つ。Coordinatorが専用`awop_test`・実loopback TLS・Production RouteでGateを実行した結果、診断Unit 2 pass、必須統合Test 1 fail、skip 0。無効Pairing Code ProbeはHTTP 401・副作用なし。有効登録POST／ClientはHTTP 200、Response検証`valid`、合成Keychain書込みProbeは`round-trip-succeeded`、RunnerのKeychain itemは`stored`、登録State書込みは`observed`まで進んだ。失敗codeは`C6_REGISTER_STATE_PERSISTENCE_FAILED`、Fixture判定は`statePersistence=invalid`。RunnerのState形式はversionを含む5 fieldだが、C6 Fixtureの`inspectRunnerRegistrationState`はversionのない4 fieldだけを許可している。次attemptはFixtureのState形式判定を固定Runner契約に合わせ、versionの正値とidentity一致を確認する。Runner製品Sourceには手を入れず、合成itemの対象限定Cleanupを維持する。Coordinatorが修正後に同じ実Gateを再実行する。

attempt-14はFixtureの登録State判定をversion 2・厳密な5 fieldとidentity一致へ修正し、診断Unit 3件、対象Typecheck／Lint／Test buildを通して`partial`で回収した。Coordinatorが同じ局所署名済み配布物・専用`awop_test`・実loopback TLS・Production RouteでGateを再実行した結果、診断Unit 3 pass、必須統合Test 1 fail、skip 0。登録State失敗は解消したが、最初の`service`起動後にRunner HostがTask結果の送信前に終了した。現Fixtureは早期終了の理由を固定codeで分類できず、Session接続・claimの到達段階も未確定である。次attemptはC6のWrite Scope内で終了code／signalと安全な固定分類、Route到達段階を観測し、Fixture原因なら修正して局所検証する。Runner／Control Plane製品Sourceの欠陥が判明した場合はTestを迂回せず、対象Repositoryと最小Scopeを`partial` Reportで返す。Raw Log、Response body、秘密値、ローカル絶対PathはEvidenceへ含めない。Coordinatorが修正後に必須Gateを再実行する。

attempt-15はRunner Hostの終了code／signalと実Route到達段階を固定値で示す診断を追加し、診断Unit 5件、対象Typecheck／Lint／Test buildを通して`partial`で回収した。Coordinatorは上記の局所署名済み配布物のArchive SHA-256一致を再確認し、専用`awop_test`・実loopback TLS・Production Routeの必須Gateを実行した。Runner Hostは終了code 1、signalなしで、Session／claim／Heartbeat／Result Routeはいずれも未観測のままTask結果送信前に失敗した。固定codeは`C6_RUNNER_SERVICE_EXITED_EARLY`。登録後の`service`起動前後が原因であり、現診断だけではFixture前提かRunner製品起動欠陥か確定できない。次attemptは捕捉済みの子プロセス出力をRaw Logとして転載せず、既知の安全な起動失敗理由へ固定分類し、配布物とRunner起動経路を読み取り専用で照合する。Fixture原因ならWrite Scope内で修正し、製品欠陥ならRepositoryと最小Scopeを`partial` Reportで提示する。Coordinatorが必要な変更後に必須Gateを再実行する。

attempt-16は子プロセス出力を安全な固定分類へ変換する診断を追加し、診断Unit 6件、対象Typecheck／Lint／Test buildを通して`partial`で回収した。Coordinatorの同じ専用`awop_test`・実loopback TLS・Production Route Gateは6 pass／1 fail／skip 0。最初の`service`は終了code 1、signalなしで、Session／claim／Heartbeat／Result Routeは未観測、起動分類は`configuration-error`だった。Runner配布物は未知の起動例外を汎用メッセージへ変換するため、内部原因はまだ未特定。Fixtureと配布物のState／Binding形式に確認できる不一致もない。C6では製品Sourceを変更できないため、[AWOP-05-11-C6-R3](./AWOP-05-11-C6-R3-runner-installed-service-bootstrap.md)へRunner起動境界の原因特定と最小修正を分離する。C6は実Gateの再検証まで`IN_PROGRESS`に保つ。

C6-R3 attempt-02の新しい局所署名済み配布物には、Runnerの`service`起動stage／reasonを固定値だけで出す診断が含まれる。Coordinatorが専用`awop_test`・実loopback TLS・Production Route Gateを実行したところ6 pass／1 fail／skip 0で、Session前の終了code 1は再現した。現Fixtureは子プロセス出力を`configuration-error`へ分類するだけで、R3の固定stage／reasonを結果に含めない。次のC6 attemptではWrite Scope内で許可済みstage／reasonだけを厳密に抽出して失敗Evidenceへ加え、Raw Log・URL・Credential・Pathは出さない。対象Test後にCoordinatorが同じ署名済み配布物を再投入し、R3の原因修正に必要な停止段階を渡す。

attempt-17はR3の固定stage／reasonを厳密なallowlistで抽出し、不正行と秘密値を結果に含めない診断を追加した。Workerの診断Unit 8件、対象Typecheck／Lint／Test build成功と差分を確認して`completed` Reportを回収した。Coordinatorの同じ局所署名済み配布物・専用`awop_test`・実loopback TLS・Production Route Gateは8 pass／1 fail／skip 0。最初の`service`は終了code 1、Session Route未到達で、固定診断は`startupStage=session-startup`、`startupReason=unknown-error`だった。C6の必須統合Testは失敗のため受け入れず、R3へSession起動内部の原因特定と修正を戻す。Raw Log・Credential・URL・ローカル絶対PathはEvidenceに含めない。

C6-R3 attempt-03はRunnerのProduction lifecycleに4段階の固定診断を追加した。現C6 Fixtureはそのstageをallowlistに含めず、実失敗段階を`unobserved`へ落とす。次attemptはWrite Scope内で`ingress-options`、`ingress-composition`、`session-connect`、`reconnect-reconciliation`だけを追加し、未知stage／reason、余分な出力、秘密値を受入Evidenceから除外する対象Testを維持する。Workerの局所確認後にCoordinatorがR3新配布物の実Gateを行う。C6の必須統合Test成功とskip0まで受け入れない。

attempt-18は4 stageの厳密なallowlistと漏洩防止Testを追加し、対象4 Test、Typecheck／Lint／Test build成功の`completed` Reportを回収した。CoordinatorはR3 attempt-03の新しい局所署名済み配布物をchecksum一致・通常macOS Keychain contextのdeep strict署名で確認し、専用`awop_test`・実loopback TLS Gateを実行した。8 pass／1 fail／skip 0でSession Route未到達、終了code 1。表示されたstageは外側の`session-startup:unknown-error`のままだった。Runnerの内側stageが先に出ていても現Fixtureは最後の固定行で上書きする。次attemptでは出力全体を転載せず、最初の有効な`unknown-error` stageを外側の後続Errorより優先する固定分類に直し、複数stageと不正行の漏洩防止Testを加える。内側stageが実際に出たかは修正後のGateで確認し、推測を原因Evidenceにしない。

attempt-19は最初の有効な`unknown-error` stageを外側の後続Errorより優先し、不正行と秘密値を除外する診断を追加した。対象4 Test、Typecheck／Lint／Test build成功の`completed` Reportを回収した。Coordinatorの同じR3 attempt-03署名済み配布物・専用`awop_test`・実loopback TLS Gateは8 pass／1 fail／skip 0。RunnerはSession Route前に終了code 1、最初の固定失敗stageは`session-connect:unknown-error`だった。現分類は先行する`credential-authority`の固定結果とCredential Authority RouteのHTTP statusを表示しないため、認証拒否とConnector接続失敗を区別できない。次attemptはC6のWrite Scope内で既存の固定Authority結果と当該実Routeの数値statusだけを安全に分類し、Raw Log・Credential・Response body・URL・Pathを出さない。Fixture原因を推定してTestを迂回せず、Coordinatorが同じArtifactで実Gateを再実行する。

attempt-20は子プロセスの固定Credential Authority結果と、実credentials Routeの数値statusを安全に分離した。対象5 Test、Typecheck／Lint／Test build成功の`partial` Reportを回収した。Coordinatorの同じ署名済み配布物・専用`awop_test`・実loopback TLS Gateは10 pass／1 fail／skip 0。credentials RouteはHTTP 200、Runnerの固定結果は`credentialAuthorityOutcome=authority-paused`。最初の失敗stageは`session-connect:unknown-error`、Session Route未到達、終了code 1だった。HTTP 200のみではAuthority判定の内容を証明できないため、R3へRunnerの`CredentialLifecycleDecision.reasonCode`を既存の固定enumだけで診断し、Keychain読取りとAuthority Response解釈のどこでPAUSEDとなるか調べる。C6は必須統合Test成功まで`IN_PROGRESS`を維持する。

C6-R3 attempt-04はRunnerの`credential-authority`診断へ既存`CredentialReasonCode`の固定値だけを加えた。現C6 Fixtureは当該理由の大文字とunderscoreを拒否するため、次attemptではWrite Scope内で6つの既存enum値を厳密に許可し、Authority結果を秘密値やRaw Logなしで表示する。未知値は`unobserved`のままにし、必須GateはCoordinatorが新しい局所署名済み配布物で再実行する。C6は`IN_PROGRESS`を維持する。

attempt-21は既存の6つの`CredentialReasonCode`だけをFixtureの固定allowlistへ追加し、対象診断Test 6件、Typecheck、Lint、Test Buildを通した`partial`として回収した。CoordinatorはR3 attempt-04の局所署名済み配布物・専用`awop_test`・実loopback TLSで必須Gateを実行し、11 pass／1 fail／skip 0を確認した。credentials RouteはHTTP 200、Runnerの固定理由は`CREDENTIAL_UNAVAILABLE`、最初の失敗stageは`session-connect:unknown-error`、Session Route未到達、終了code 1だった。HTTP 200とこの理由だけでは、Authority応答のContract不一致・Credential metadata判定・その他のRunner内失敗を区別できない。次attemptではWrite Scope内のTest Fixtureで実credentials RouteのResponse cloneを固定C5 Protocolで検証し、`operation`／`decision.status`／metadataの有無・形式の固定分類だけを安全に記録する。認証Headerの値、Credential、metadataの値、Response body、Raw Log、URL、Pathは記録しない。既存の必須Gate条件を緩めず、同じ署名済みArtifactで再実行して原因境界を確定する。C6は`IN_PROGRESS`を維持する。

attempt-22はcredentials Route応答のcloneを固定C5 Protocolで検証し、固定分類だけを診断へ追加した`partial`として回収した。対象Test 11件、Typecheck、Lint、Test Buildは成功し、Worker環境の必須統合Test skipは受入に数えない。Coordinatorが同じ局所署名済みArtifact・専用`awop_test`・実loopback TLS Gateを再実行した結果は11 pass／1 fail／skip 0。応答は`valid`、`operation=inspect`、`decision.status=CURRENT`、metadataあり・形式有効だったが、Runnerは`CREDENTIAL_UNAVAILABLE`でSession Route前に終了した。Runner側のHTTP→Credential Lifecycle日時変換が原因候補と判明したため、[C6-R3](./AWOP-05-11-C6-R3-runner-installed-service-bootstrap.md)のWrite Scopeへ最小2 Pathを追加してWorkerへ返す。C6の必須Gate条件は維持し、修正後の新しい署名済み配布物で再確認する。

C6-R3 attempt-05の修正Snapshotから新たに局所署名済み配布物を作成し、専用`awop_test`・実loopback TLS Gateを実行した。11 pass／1 fail／skip 0。Credential Authorityは`authority-available`、Session RouteはHTTP 200、Heartbeatは受理された。RunnerはResult Routeへ到達するが、同RouteはHTTP 503を返してResultが受理されず、最初のServiceは60秒以内に成功Resultを届けられない。結果を再現して`routeStage=result`、`routeStatus=503`、`routeOutcome=rejected`、`resultOutcome=rejected`を固定診断で確認した。R3のservice起動修正は成立したが、C6のResult永続化・再接続・拒否系の受入は未確認。Control PlaneのProduction Result RouteとFixtureの境界を非重複Follow-upで切り分ける。C6は`IN_PROGRESS`を維持する。

C6-R4 attempt-01はProduction Result Routeの既知Errorを固定codeで分類したが、Coordinatorの同じ局所署名済みRunner・専用`awop_test`・実loopback TLS Gateは11 pass／1 fail／skip 0、Result Route HTTP 503のままだった。現診断では実Result requestが固定C5 Protocolに適合するかと、Routeの固定Error response codeが未観測で、R4修正対象を確定できない。次attemptはC6のTest専用Write ScopeでResult requestを固定Protocolで検証し、必要ならpayload digest一致を固定分類する。Responseの既知Error codeもallowlistのみ抽出し、request／response body、Credential、Raw Log、URL、PathをEvidenceに含めない。成功条件や実Routeを迂回せず、同じArtifactで必須Gateを再実行する。

attempt-23はResult requestの固定C5 Protocol検証、payload digest一致、Result Routeのallowlist Error code分類をTest専用Scopeへ追加した`partial`として回収した。Workerの対象Test 12件、Typecheck、Lint、Test Buildは成功し、必須統合CaseのWorker-local skipは受入に数えない。Coordinatorの同じ局所署名済みRunner・専用`awop_test`・実loopback TLS Gateは12 pass／1 fail／skip 0。実Result requestは`resultProtocolValidation=valid`、`resultPayloadDigest=matched`、ResponseはHTTP 503・`resultErrorCode=TASK_TRANSPORT_UNAVAILABLE`だった。C1の対象DB IntegrationもRepository指定のJITI import設定で専用`awop_test`上1 pass／skip 0。基礎ingressは動くが、実Production RouteのResult経路で失敗している。次attemptはResult requestのBearer Credential、runnerId、sessionId、restoreGenerationを、同じGate内の登録・受理済みSessionと値を出さずに一致／不一致／未観測だけで分類する。Response body、Credential、Raw Log、URL、PathはEvidenceに含めず、必須Gate条件を維持する。C6は`IN_PROGRESS`。

attempt-24はResult requestのBearer Credential、Runner ID、Session ID、Restore Generationを登録情報とDB上の受理済みSessionに対して、一致／不一致／未観測だけで分類するTest専用変更を`partial`として回収した。対象診断Test 1件、Test全体の局所12件、Typecheck、Lint、Test Buildは成功。局所の必須統合Case skipは受入に数えない。Coordinatorの実Gateは未実施で、同じControl Plane worktreeの製品SourceをC6-R4 Workerが作業中のため、そのSnapshotが確定してから専用`awop_test`・実loopback TLS・同じ署名済みRunnerで再実行する。C6は`IN_PROGRESS`を維持する。

C6-R4 attempt-02回収後の安定SnapshotでCoordinatorが同じ局所署名済みRunner・専用`awop_test`・実loopback TLS Gateを再実行した結果は12 pass／1 fail／skip 0。Result requestは固定C5 Protocolで`valid`、payload digestは`matched`、Bearer Credential・Runner ID・Restore Generationは登録情報と一致した。Result RouteはHTTP 401・`RUNNER_AUTHENTICATION_FAILED`を返し、Result Session IDだけが観測時のDB上の`CONNECTED` Session IDと不一致だった。R4の固定code分類で以前の503の内側の認証拒否が可視化されたが、Session切替の時点と原因は未確定。次attemptはTest専用Scopeで、Result Session IDが先にHTTP 200を返したSession connectのどれに属するか、Result前の接続回数、claim／HeartbeatとSession切替の順序を値を出さない固定分類で調べる。Runner／Control Plane Sourceは変更せず、Credential・Session ID・Raw Log・URL・PathをEvidenceに載せない。必須Gate条件を維持し、Coordinatorが同じArtifactで再実行する。C6は`IN_PROGRESS`。

attempt-25は`partial`として回収したが、変更Pathは0件で、前段に指定した接続履歴診断は追加されなかった。局所Typecheck・Lint・Test Build・既存診断Testは成功したものの、Reportの実Gate記述は古いHTTP 503の結果を参照しており、Coordinator確認済みのHTTP 401／Session ID不一致を反映していない。同じSnapshotで実Gateを再実行しても新しい分類は得られない。次attemptではTest専用Write Scopeへ実際に診断を追加する。Result送信Sessionが成功済みconnectの最初／最新／いずれでもないか、Resultより前に成功したconnect件数、claimとHeartbeatがどのSessionの前後で起きたかを、値・Raw Logを出さない固定分類で観測する。局所Testで分類と漏洩防止を検証し、`partial` Reportには変更Pathと新しい分類項目を記載する。実DB／TLS GateはCoordinatorがその差分回収後に行う。C6は`IN_PROGRESS`を維持する。

attempt-26はTest専用2 PathでRoute要求／応答順序とSession照合の固定分類を追加した`partial`として回収した。Workerの局所Typecheck・Lint・Test Build・対象診断Test 3件は成功。Coordinatorが同じ局所署名済みRunner・専用`awop_test`・実loopback TLS Gateを再実行した結果は13 pass／1 fail／skip 0。Result RouteはHTTP 401・`RUNNER_AUTHENTICATION_FAILED`、Result Session IDは現`CONNECTED` Sessionと不一致。Result要求前に成功応答を返したSession connectは4回で、Result Session IDはそのどれとも一致しなかった。claim／Heartbeatの後にも接続が繰り返され、HeartbeatのSession位置は`mixed`。この結果だけではResultのSessionがclaim時のSessionなのか、成功／失敗した接続要求のどれなのか、DB上の旧Sessionなのかを確定できない。次attemptはC6のTest専用Scopeで、Result Session IDと実際に`CLAIMED`を返したclaim要求のSession ID、全connect要求の成功／拒否別Session ID、Result時点のDB上の同Sessionの存在・状態を値を出さず固定分類する。実Gateの秘密値、ID、Raw Log、URL、Pathは掲載しない。Runner／Control Plane Sourceの修正を推測せず、結果で所有Scopeを決める。C6は`IN_PROGRESS`を維持する。

attempt-27はTest専用1 Pathへclaim・connect要求・DB Session状態の固定照合を追加した`partial`として回収した。Workerの対象診断Test 6件、Typecheck、Lint、Test Buildは成功。Coordinatorの同じ局所署名済みRunner・専用`awop_test`・実loopback TLS Gateは16 pass／1 fail／skip 0。Result RouteはHTTP 401・`RUNNER_AUTHENTICATION_FAILED`。Result Sessionは実際に`CLAIMED`を返したclaimのSessionと一致し、接続要求は受理済みだが、Result時点のDB状態は`CLOSED`だった。Runnerの一般TaskとRemote Cancel loopは同じSession connect Routeへ別のSession IDで並行接続し、Control Planeは新Sessionで旧Sessionを閉じる。競合の局所再現と最小修正を[AWOP-05-11-C6-R5](./AWOP-05-11-C6-R5-runner-shared-session-lifecycle.md)へ分離する。C6の必須Gateと親の受入は維持し、新しい局所署名済みRunnerで再確認する。C6は`IN_PROGRESS`。

C6-R5 attempt-01のRunner共有Session修正から生成した新しい局所署名済み配布物で、専用`awop_test`・実loopback TLS Gateを再実行した。16 pass／1 fail／skip 0。Resultは現`CONNECTED` Sessionで実Routeに受理され、Session・Protocol・digestの前段Assertionは通過した。失敗箇所はResult後の実Heartbeat観測Assertionであり、現FixtureのTask `git status`が10秒間隔のHeartbeatより早く完了するため、成功時ほどHeartbeatを観測できない。DB一意性、再接続、拒否系Assertionには進んでいない。次attemptはC6のTest専用Write Scopeで、実Runner Taskを有限時間だけ継続して本物のHeartbeatを観測可能にする安全なFixtureを用意する。Heartbeat条件を削除／mock化せず、Task timeout・cleanup・専用DB隔離を維持し、局所TestとCoordinatorの同じArtifactによる実Gateで確認する。C6は`IN_PROGRESS`。

attempt-28はTask Fixtureのcommandを`git status`から25秒指定の`sleep`へ変更した`partial`として回収した。Workerの局所診断Test 16件、Typecheck、Lint、Test Buildは成功したが、必須実Gateは未実施。Coordinatorが同じR5署名済みRunner・専用`awop_test`・実loopback TLSで再実行すると16 pass／1 fail／skip 0、前回と同じHeartbeat観測Assertionで短時間のうちに停止した。Resultの有効Session／受理Assertionは通過したが、`sleep`が実際に25秒間正常実行された証拠はなく、Result statusのAssertionはHeartbeatの後にあるため未到達。次attemptではHeartbeat条件を維持しつつ、Result status・started／timedOut／exit分類とTask実行時間を秘密値・Raw Logなしの固定分類で先に確認し、Fixture commandが失敗または即時終了している原因を特定する。単に待機時間を増やしたりHeartbeatのAssertionを削除したりしない。Runner Source変更が必要ならTestを迂回せず`partial` ReportでScopeを提示する。C6は`IN_PROGRESS`。

attempt-29はTest専用1 PathでResult status・started／timedOut／exitとclaimからResultまでの時間を固定分類し、17件の局所診断Test、Typecheck、Lint、Test Build成功の`partial`として回収した。Coordinatorが同じR5署名済みRunner・専用`awop_test`・実loopback TLSで必須Gateを再実行すると17 pass／1 fail／skip 0。Result要求は現`CONNECTED` Sessionと一致し実Routeで受理されたが、固定結果は`status=other`、`started=no`、`timedOut=no`、`exit=unobserved`、`claimToResultDuration=under-heartbeat-interval`で、完了statusのAssertionで停止した。`sleep`が早く正常完了したという前回の推測は成立せず、Task開始前の拒否を調べる必要がある。RunnerのResult契約には`DISABLED`と固定`reason`があり、HTTP転送は許可済みreasonだけを通す。次attemptはC6のTest専用Scopeでstatusの`DISABLED`と既存の安全なreason enumを厳密なallowlistで分類し、未知値・Raw Log・Credential・URL・Pathを表示しない局所Testを加える。実Gateで停止理由を確定し、Fixture前提不足なら同Scopeで最小修正、製品欠陥なら対象Repository／最小Scopeを`partial` Reportで示す。Heartbeat、DB一意性、再接続と拒否系の成功条件は維持する。C6は`IN_PROGRESS`。

attempt-30はTest専用1 Pathで`DISABLED`と既存20種の固定reasonを厳密に分類し、未知・欠損値や秘密値を`unobserved`へ落とす診断を追加した。局所18件pass・必須ライブCaseはWorker環境でskip、Typecheck・Lint・Test Buildは成功し、`partial`として回収した。Coordinatorの同じR5署名済みRunner・専用`awop_test`・実loopback TLS Gateは18 pass／1 fail／skip 0。Resultは現Sessionで受理されたが、Task Resultは`status=disabled`、`reason=worktree-boundary-unavailable`、`started=no`、Heartbeat間隔未満で、正常完了Assertionで停止した。Runnerのinstalled Task input resolverはRepository Binding解決後、ローカルRepositoryの`refs/remotes/origin/HEAD`からbase branchを読む。一方、C6の`createLocalGitRepository` Fixtureはローカル`main`の空Commitと`origin` URLを作るだけで、remote tracking ref／remote HEADを作らない。この不足が停止理由の具体的な候補である。次attemptはC6のTest専用ScopeでGit Fixtureのremote HEAD前提を安全に満たし、既存Repository識別とWorktree境界を保ったまま、対象Fixture TestとCoordinatorの実Gateで確認する。もしなお同じreasonなら、Binding／Worktreeの次の失敗点を値・Path・Raw Logを出さずに切り分ける。Heartbeat、DB一意性、再接続、拒否系条件は緩めない。C6は`IN_PROGRESS`。

attempt-31はGit Fixtureだけにローカル`main`からのremote tracking refと`origin/HEAD`を追加した`partial`として回収した。外部Fetchは行わず、Workerはremote HEADが`origin/main`を指し同じCommitへ解決すること、局所18 pass／必須ライブCase 1 skip、Typecheck・Lint・Test Buildを確認した。Coordinatorの同じR5署名済みRunner・専用`awop_test`・実loopback TLS Gateは18 pass／1 fail／skip 0。Resultは現Sessionで受理され、Taskはなお`started=no`だが、理由は前回の`worktree-boundary-unavailable`から`process-start-rejected`へ進んだ。Worktree解決の前提不足は解消したとみられるが、今回の理由は実Process起動拒否とJournalの副作用前後の例外を含み得るため、原因をまだ断定しない。次attemptはC6のTest専用Scopeで、FixtureのRunner状態DirectoryにあるTask Operation Journalの対象Operationについて、記録有無・固定status・Result有無／固定reasonを厳密な分類だけで確認し、実行境界がResultを返したのか途中で例外化したのかを切り分ける。必要ならWorktree／Repository Bindingの存在も値なしで分類する。Journal本文、Credential、ID、Path、Raw LogはEvidenceへ出さず、既存の実Gate成功条件を維持する。原因がFixtureなら最小修正、製品欠陥なら対象RepositoryとScopeを`partial` Reportで示す。C6は`IN_PROGRESS`。

attempt-32は`partial` Reportとして回収したが変更Pathは0件で、指定したJournal診断は追加されなかった。Workerは既存のResult要求ID照合を再確認し、Reportで古いattempt-23時点のHTTP 503を「提示されたfeedback」と記した。最新のCoordinator実Gateは直前のattempt-31後に実施した18 pass／1 fail／skip 0、Task `process-start-rejected`である。差分がないため実Gateの再実行は新しい情報を生まない。次attemptではTest専用Write Scopeの`awop-05-11-c6-live-transport.test.ts`または必要なFixtureに、対象Operation Journalの`RECEIVED`／`FAILED`／`UNKNOWN`等の固定status、保存Resultの有無と許可済みreasonのみを分類する実際の差分と、その漏洩防止を確かめる局所Testを追加する。Journal本文・ID・Path・Credential・Raw Logを表示せず、Run後にCoordinatorが同じ署名済みRunnerで実Gateを行う。既存のResult要求ID照合とHeartbeat／DB一意性／拒否系条件は維持し、C6は`IN_PROGRESS`。

attempt-33はBearer Header欠落を`unobserved`へ分類するTest専用1 Pathの小変更を`partial`として回収した。局所18 pass／必須ライブCase 1 skip、Typecheck・Lint・Test Build成功。指定したJournal診断は追加されず、Reportは再び古いHTTP 503を「共有された前回Gate」と記した。CoordinatorがRuntime attempt stateを確認すると、attempt-23後の`_request-changes` feedbackが新しいDispatchへ継承され続けていた。正式Ticket末尾と最新Reportだけを更新してもWorker Host Promptの古いfeedbackは置換されないため、今回のREVIEWに対して`_request-changes`で最新の停止理由と作業を明示してから再Dispatchする。同じSnapshotの実Gateは繰り返さない。次attemptはJournal診断の実差分を必要とし、Bearer／Runner／Session照合の追加作業は不要。C6は`IN_PROGRESS`。

attempt-34はTest専用2 Pathへ対象Task Operation Journalの固定status・Result field有無・許可済みreason分類と漏洩防止Testを追加し、局所19 pass／必須ライブCase 1 skip、Typecheck・Lint・Test Build成功の`partial`として回収した。Coordinatorの同じR5署名済みRunner・専用`awop_test`・実loopback TLS Gateは19 pass／1 fail／skip 0。実Resultは現Sessionで受理、Taskは`status=disabled`・`reason=process-start-rejected`・`started=no`。Journalは`record=present`・`status=UNKNOWN`・`result=present`・`reason=unobserved`だった。`result=present`はJSON fieldが存在するだけで`null`かObjectか不明。Runner Journalの`receiveAndRun`はeffect例外時に`UNKNOWN`と`result:null`を保存する一方、実行境界が`UNKNOWN` Resultを返す場合はResult Objectを保存する。次attemptはC6 Test専用Scopeでこの差を固定分類し、Worktree作成済みとRepository Bindingの状態を値なしで確認する。Journal本文、ID、Path、Credential、Raw Logは出さず、Runner SourceはC6で変更しない。実Gateで失敗境界を確定し、Fixtureなら最小修正、製品Sourceなら別の非重複Follow-upを起票する。Heartbeat、DB一意性、再接続、拒否系条件は維持し、C6は`IN_PROGRESS`。

attempt-35はTest専用2 PathでJournal Resultの`null`／Object分類とWorktree／Repository Bindingの固定状態分類を追加した`partial`として回収した。局所20 pass／必須ライブCase 1 skip、Typecheck・Lint・Test Build成功。Coordinatorは対象ライブCaseだけを同じ局所署名済みRunner・専用`awop_test`・実loopback TLSで実行し、1 fail／skip 0。実Resultは現Sessionで受理されたが、Taskは`status=disabled`・`reason=process-start-rejected`・`started=no`。Journalは`record=present`・`status=UNKNOWN`・`resultValue=null`、Worktreeは`created`、Repository Bindingは`matching`だった。これはRunnerがWorktree作成後のTask effectで例外化したことを示し、単なるProcess開始拒否ではない。C6 Test専用ScopeでRunner内部の原因を修正できないため、[C6-R6](./AWOP-05-11-C6-R6-runner-task-effect-exception.md)へ局所再現と最小修正を分離した。同じSnapshotのC6ライブGateは繰り返さず、R6修正からの新配布物で再確認する。C6は`IN_PROGRESS`。

C6-R6 attempt-01は変更Path 0件で`partial`回収した。Runnerの既存installed Task局所TestはWorktree作成・Binding公開後、未構成OS capabilityにより`os-boundary-unavailable`へ安全に停止し、C6実Gateの`UNKNOWN`／`result:null`を再現しない。CoordinatorがC6 FixtureとRunner Sourceを照合すると、Fixtureの`writeInstalledRepositoryBinding`は一時Repositoryの字句Pathを保存し、Runnerの`readRepositoryRoot`は`realpath`済みPathを返して再公開する。一時Root自体も字句Pathと実Pathが異なることを値なしで確認した。Binding Storeは既存値と公開値の`localRoot`が異なると失敗するため、このFixture不一致が例外候補となった。R6の製品修正を推測せず、C6 Test専用ScopeでBinding Pathを正規化し、局所検証後に既存署名済みRunnerで対象ライブ1ケースだけを確認する。C6は`IN_PROGRESS`。

C6 attempt-36はTest専用2 Pathの`realpath`修正を`partial`として回収した。局所20 pass／0 fail／必須ライブCase 1 skip、Typecheck・Test Build・Lint・差分checkは成功。Coordinatorは同じ署名済みRunner・専用DB・実TLSで対象ライブ1ケースだけを実行し、0 pass／1 fail／skip 0。Resultは`DISABLED`・`os-boundary-unavailable`・`started=no`、Journalは`FAILED`・Result Object、Worktreeは`created`、Bindingは`matching`。旧`UNKNOWN`／`result:null`の原因はFixtureのRoot表現不一致と判明した。残るOS境界はADR 0003の人間承認済み決定により現Macでは採用されていない。実証可能な隔離方式またはHostと採用判断が得られるまで、実Task開始を要求する本Ticketは前提待ちとする。

## R10受入後の再開範囲（2026-09-26）

R10は試験専用VM境界で実Guest正常Taskと認証済みResult、Guest停止・共有解除を確認して`DONE`。利用者はinstalled `service`への試験専用接続案を承認し、非重複のRunner Sourceを[C6-R12](./AWOP-05-11-C6-R12-installed-service-test-vm-bridge.md)で実装中である。このためC6は`BLOCKED`から`IN_PROGRESS`へ戻す。

現C6合成Taskは`command=sleep`だが、R10境界はWorktree内の固定合成scriptだけを受理する。次attemptは本TicketのTest専用Write Scopeで、既存のHeartbeat観測期間を維持する固定scriptを合成Repositoryへ置き、payloadとRunnerの入力解決がR10のCommand契約に一致するかを局所Testで確認する。固定script以外のCommand許可や製品Source変更を行わない。R12のinstalled接続が未完成の間は実DB／TLS・署名済みRunner全体Gateを実行しない。R12の対象局所Test後、CoordinatorがC6の実Task／Result／Heartbeat対象ライブCaseを先に1回確認し、原因が残らない最終Snapshotで拒否・再接続を含む必須Gateを1回行う。

## attempt-37回収後の局所契約訂正（2026-09-26）

Workerは合成Repositoryへ固定`task-command-r9.sh`をGit追跡・実行可能として追加し、既存25秒のHeartbeat観測期間を保持した。局所21 pass／0 fail／必須ライブCase 1 skip、Test Build、Typecheck、対象Lint、差分checkは成功。R12未完成のため実DB／TLS Gateは実行していない。

CoordinatorがR10境界の`start`を照合すると、`request.command`は固定Guest Path `/Volumes/My Shared Files/task-command-r9.sh`と完全一致しなければTask開始前に拒否される。一方attempt-37のC6 payloadは相対名`task-command-r9.sh`のままで、Worker Reportの「対応」は実境界の入力契約まで証明していない。次attemptはC6のTest専用Scopeでpayloadを固定Guest Pathへ合わせ、既存の合成Repository内script実体、Git基準への追跡、25秒観測を維持する。固定Path以外の許可、R10製品境界の変更、全体Gateの早期実行はしない。局所Testでpayload文字列とscript実体の対応を確認する。

R12の試験専用installed `service`は固定Fixture ID、Guest Bundle、VM Host executableの6引数を要求する。現在のC6ライブCaseは最初と再接続後のserviceを引数なしで起動している。R12の修正Snapshotと局所契約を確認した後、同じTest専用Scopeで両起動を試験専用引数へ合わせる。未登録Stateの否定Caseは通常起動を維持する。Guest／Hostの入力PathはCoordinatorが実Gate時に局所環境から渡し、秘密値・絶対PathをTest結果や外部Evidenceへ載せない。実Guest前に引数欠落、誤Fixture、固定Command不一致の局所否定Caseをまとめて確認し、失敗が確定している全体Gateを繰り返さない。

現ライブCaseの最初のResult待ちは60秒で、R10の実Guest正常Taskは固定scriptが即終了しても約45秒を要した。C6はHeartbeat観測用scriptが25秒動くため、同じ60秒待ちでは正常Result前にTest Harnessだけが時間切れになる。試験専用引数を接続する際、Guest起動の実測時間と25秒Taskを根拠にこの待ちだけを有界に調整する。Task実行期限や製品Resource既定値を変更せず、失敗時の安全停止・cleanupを維持する。

## attempt-38回収後の次の局所作業（2026-09-26）

WorkerはC6 payloadをR10の固定Guest絶対Pathへ合わせ、変更前に失敗・変更後に成功する対象局所Test 1件を確認した。実DB／TLS GateはR12未完成のため未実施。固定scriptのGit追跡、実行可能性、25秒のHeartbeat観測期間は維持した。Ticketは`IN_PROGRESS`。

R12 attempt-01のCLI契約は`service`の後に試験専用Marker、固定Fixture ID、Guest Bundle、VM Host executableを渡す。現C6ライブCaseは引数なしで最初と再接続後のserviceを起動する。次attemptは上記の2箇所だけを試験専用引数へ変更し、未登録Stateの否定Caseは通常起動のままにする。局所環境で受け取るGuest／Host PathはTest結果・Error・外部Evidenceへ載せず、不足なら必須Caseをskipせず明示的に失敗させる。併せて最初のResult待ち60秒を、R10実測約45秒と本Fixtureの25秒を収める有限の待ちへ調整する。製品RunnerのTask期限はR12側の試験専用入力で扱い、本Ticketから変更しない。まず引数構築・欠落・Fixture不一致と待ち条件の局所Testを行い、R12完成前に全体Gateを実行しない。

## attempt-39回収と対象ライブCase（2026-09-26）

Workerは初回・再接続のinstalled `service`にR12固定引数を渡し、入力欠落・Fixture不一致の否定Caseと有限90秒のResult待ちを追加した。局所23 pass／0 fail／必須ライブCase 1 skip、Typecheck・Test Build・対象Lint・差分checkは成功。CoordinatorはR12 attempt-02から署名したRunner、専用`awop_test`、実loopback TLS、最新Control Plane Production Buildで対象ライブCaseのみを実行し、0 pass／1 fail／skip 0。登録、claim、Worktree作成、Binding照合、認証済みResultに到達したが、Taskは開始前に`process-group-stop-boundary-unavailable`で`DISABLED`。C6 Fixtureの引数と待機条件は成立しており、Runner installed compositionがTask GateのStop Capabilityを供給していない。R12で`prepareTaskExecution`の全前提を一括監査し、試験専用経路を修正する。C6は`IN_PROGRESS`のまま、同じSnapshotのライブCaseを繰り返さない。

R12 attempt-03は試験専用installed経路にStop／Queue／Availability／Resource／Owner Policyをまとめて供給し、Coordinator環境の対象Unitは11 pass／skip 0。新しい局所署名済みRunnerでC6対象ライブCaseを実行すると0 pass／1 fail／skip 0で、Taskは`started=yes`となったがGuest起動前とみられる短時間で非0終了した。VM Hostの固定入力検査をR10成功Fixtureと一括比較した結果、C6の`createLocalGitRepository`は固定scriptだけをGit追跡し、Host必須の`.awop-c6-r8-worktree`（内容`AWOP_C6_R8_WORKTREE`と改行）を生成・追跡していない。次attemptはC6のTest専用Fixtureにこの固定Markerを追加し、合成Repositoryから作るWorktreeへ同じ内容が現れる局所Testを加える。Command、25秒、通常RunnerのDISABLED、Hostの検査を変えず、局所成功後にCoordinatorが同じC6対象ライブCaseを1回確認する。

attempt-40は固定Markerを合成Repositoryへ追加・Git追跡し、実Worktreeへの反映を対象局所Testで確認した。23 pass／0 fail／必須ライブCase 1 skip、Typecheck・Test Build・Lintは成功。Coordinatorの専用`awop_test`／実TLS／同じ署名済みRunner対象ライブCaseでは、Guest Taskの正常Result、Heartbeat、Result Route受理と現Session一致まで進み、0 pass／1 fail／skip 0。失敗はCommand Outboxが`SENT`のままという永続状態のAssertionで、待機不足ではない。Result保存経路にOutboxの原子的遷移がなく、`SENT`は再配送候補になるため、製品側の非重複Scopeを[C6-R4](./AWOP-05-11-C6-R4-production-result-route.md)へ戻した。C6 Testの`ACKNOWLEDGED`期待は根拠なく緩めず、R4の修正と対象実DB回帰後に同じライブCaseを再実行する。

## R4修正後の対象ライブCase（2026-09-26）

R4 attempt-04の対象C1実DB Integrationは1 pass／0 fail／skip 0。Coordinatorは同じ局所署名済みRunner・専用`awop_test`・実loopback TLSでC6対象ライブCaseを1回実行した。実Guest正常Task、Heartbeat、Resultの一意保存、Outbox `ACKNOWLEDGED`、同一Result再送、異Payload・別Project・stale Execution拒否まで通過。Case全体は0 pass／1 fail／skip 0で、最初のServiceを止める`terminate()`が10秒以内に終了せず`SIGKILL`へ進み、`assert.notEqual(signal, "SIGKILL")`で停止した。再接続以降は未検証。次attemptはTest専用FixtureとRunnerの既存停止契約を読み取り、SIGTERMから終了までの有界時間を局所的に分類する。単なるFixture待ち時間不足なら根拠を示して最小修正し、Runner製品側の停止欠陥なら非重複Ticketの対象をReportする。Result・ACK・拒否条件は維持し、原因が定まるまで同じ全体Gateを繰り返さない。

## attempt-41回収後の停止原因（2026-09-26）

Workerは最初と再接続後のService停止待ちを30秒へ延ばし、局所23 pass／必須ライブCase 1 skip、Typecheck・Test Build・Lintを通した。Coordinatorが対象ライブCaseを再実行すると、実Guest正常Task、Heartbeat、Result一意保存、Outbox ACK、再送・拒否系を通過した後、最初のService停止で再び`SIGKILL`となった。0 pass／1 fail／skip 0、再接続以降は未到達。8.4のTask process group停止猶予とService自身の停止待ちは別であり、待機延長は原因を解消しない。Runner `main.ts`では`adapter.run`の停止後も長時間動くTask claim loopを`Promise.all`で待ち、loopのabortはその待ちの`finally`で初めて実行される。停止待ち循環をRunnerの非重複[C6-R13](./AWOP-05-11-C6-R13-installed-service-graceful-stop.md)に分離した。C6はIN_PROGRESSを保ち、R13修正と新しい署名済み配布物まで同じライブCaseを再実行しない。

## R13修正後の対象ライブCase（2026-09-26）

R13を局所署名済みRunnerへ反映した専用`awop_test`／実TLS対象ライブCaseは0 pass／1 fail／skip 0。最初と再接続後のService停止は両方とも`SIGKILL`なしに通り、新Sessionと旧Session拒否も確認した。次の失敗は、2件目の合成Repositoryを作る際に1件目と同じ固定`normalized_identifier`を新しいRepository行へ挿入し、DB一意制約に違反したこと。C6のTest専用Scopeで、2件目のRepository識別子と合成Git Remote／Bindingの対応を保つ最小修正を行う。Runner製品SourceやDB制約を変更せず、既に成功したR13停止Gateを独立に繰り返さない。局所修正後にC6対象ライブCaseの残りだけを確認する。

## attempt-42回収後の対象ライブCase（2026-09-26）

attempt-42で2件目のRepository識別子は分離された。Coordinatorの同じ局所署名済みRunner・専用`awop_test`・実TLS対象Caseは0 pass／1 fail／skip 0で、2件目の合成Task Fixture作成時に`leases_held_runner_key`の一意制約（`runner_id`）に違反した。最初のTaskの`HELD` Leaseと同じRunnerへ2件目の`HELD` Leaseを挿入している。これはRunnerの通信結果ではなく合成FixtureのDB状態衝突である。Workerは1件目のResult後のLease／Claim／Executionの実状態を確認し、2件目に進む前のFixture状態遷移を既存の本番Contractに沿って最小修正すること。2件目以降のFixtureとAssertionも一度に静的点検し、同型のDB制約衝突をまとめて除く。製品Runner／DB制約・期待HTTP statusを変更しない。局所DB Fixture検証を先に行い、同じ署名済みRunnerで対象ライブCaseを再実行する。

attempt-43は`local-test-db` Profileの環境Source不足によりWorker実行前に終了し、変更Pathは0件。Ticket指定の`none` Profileでattempt-44へ再割当し、専用DB／TLS GateはCoordinatorが担う。実行環境の失敗はTicketの外部 blocker と扱わず、状態`IN_PROGRESS`を維持する。

## attempt-44の最終受入Evidence（2026-09-26）

Workerは1件目の実Result受理後に合成FixtureのLease=`HELD`、Claim=`ACTIVE`、Execution=`RUNNING`を確認し、同一DB TransactionでExecution=`SUCCEEDED`、Claim=`COMPLETED`、Lease=`RELEASED`へ遷移してから2件目を作るよう修正した。後続Fixtureを静的点検し、追加の同型制約衝突を認めなかった。対象の型検査、Lint、Test Build、Guestなし局所23件はpass、必須ライブ1件のWorker側skipは受入に数えていない。Coordinatorは同じ局所署名済みR13 Runner・専用`awop_test`・実TLS・実Next.js Routeで必須ライブCaseを実行し、**1 pass／0 fail／0 skip**、約73秒だった。正常Task／Heartbeat／Result一意保存、Service正常停止、新Session再接続、旧Session・stale Execution・重複Operation・別Project・失効Credentialの拒否、未設定RunnerのTask開始前fail closedまで通過した。C0固定Commit `29732f6cb14d19478b0466d9403f5574a91f72ff`は両Consumerのpackage／lockfileと配布物packageで一致。対象Fileにローカル絶対Path・Credential material・末尾空白はなく、仕様RepositoryとRuntime Repositoryの`git diff --check`も成功した。同Snapshotの成功済みGuest Caseを再実行せず、C6の受入条件を満たす。
