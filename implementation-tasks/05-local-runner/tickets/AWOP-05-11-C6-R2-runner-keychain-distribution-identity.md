# AWOP-05-11-C6-R2: 配布RunnerのData Protection Keychain identity

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-runner`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.1、8.6、8.7、[13 決定事項](../../../requirements/13-decisions.md) B-06
- 対応AC：AC-08、AC-17、AC-21
- 依存：AWOP-05-03-D1-R6、AWOP-05-03-D3、AWOP-05-10-F5、AWOP-05-11-C5。C6 attempt-12の実Keychain失敗を入力とする
- Environment Profile：`none`。実macOS Keychainと専用`awop_test`の最終確認はCoordinatorが行う

## 目的

C5固定Protocolを含む配布Runnerのnative Keychain bridgeに、macOS Data Protection Keychainが認める固定application identityを与え、合成Credentialの保存・読出し・対象限定Cleanupを成立させる。C6の実Route Gateを登録後のSessionへ進める。

## Write Scope

- `packaging/release.ts`（配布Bundle、署名Entitlement、Profile整合とfail-closedに限る）
- `native/keychain-bridge.ts`（配布Bundle内Bridge Pathの変更が不可欠な場合だけ）
- `tests/unit/awop-05-10-c0-distribution-signing.test.ts`
- `tests/integration/awop-05-10-c0-distribution-signing.test.ts`

既存Keychain service／account、Credential形式、`native/keychain-bridge.swift`のData Protection Keychain指定、Control Plane Fixture、Runner Transport／Task Source、Schema、Protocolは変更しない。追加PathやSwift変更が不可欠なら、編集前に理由と最小Scopeを`partial` Reportで返す。

## 対象

- [x] Runner配布物内のBridgeが使用する固定application identityと対応するProvisioning Profileの配置・署名契約を、既存B-06／D1-R6境界に沿って実装する
- [x] Profile欠落、Bundle ID／Team／application identity不一致、署名Entitlement欠落ではApple提出や実Keychain操作前にfail closedする
- [x] signed BundleのBridgeを固定Pathから呼び出し、任意Access GroupやKeychain PathをRequest／argv／環境変数で受け取らない
- [x] 既存C5固定Protocol、Runner install layout、未署名配布物Build／verifyを維持する

## 対象外

- Apple Developer PortalでのProfile作成・変更、証明書／Private KeyのImport、Apple notarization送信、公開配布
- Login Keychain fallback、Credential移行、Access Groupの推測追加、既存Credentialの読出し・削除
- C6 Test Fixture、Control Plane／Protocol Source、Task配送仕様の変更

## 受け入れ条件

- [x] 配布Bridgeの署名Entitlementと承認済みProfileが同じ固定application identityを示し、Bundle全体の`codesign --verify --deep --strict`が成功する
- [x] 承認済み実macOS user contextで、C5固定成果から作った署名済み隔離配布物の合成Keychain itemをsave／get／deleteでき、対象itemだけをCleanupする
- [x] C6実Gateの有効Pairing Code登録がKeychain保存と登録State永続化を越え、認証済みRouteへ進む。C6全体のSession／Claim／Result／Reconnect最終受入はC6が所有する
- [x] Profile／Entitlement欠落または不一致はfail closedし、Credential値、Profile内容、Team ID、Raw Log、ローカル絶対PathをEvidenceへ記録しない
- [x] 対象Unit／Integration、Runner Typecheck、Native／配布Build、`git diff --check`が成功する。Runner Repositoryに対象Lint設定はない

## 起票根拠とREADY Gate（2026-09-24）

C6 attempt-12の専用`awop_test`・実loopback TLS Gateでは、無効Pairing CodeがHTTP 401、有効登録POSTがHTTP 200に達したが、配布BridgeのData Protection Keychain `save`は`unavailable`、項目は`not-found`、登録Stateは`missing`で必須統合Testが失敗した。CoordinatorはC5 ZIPの固定checksumを確認し、同じAppの隔離Copyへ既存Developer ID Application identityで局所署名した。Bridgeを含むdeep signatureとTeam IDの存在は確認できたが、同じGateの`save`は再び`unavailable`だった。局所署名CopyのAppとBridgeにapplication identity／Keychain group Entitlementとembedded Profileはない。Host側には有効な署名Identityがあり、sandbox内での0件表示は可視性差だった。

既存D3の実機Evidenceでは、Data Protection Keychainだけがapplication identity／Provisioning不足で`unavailable`となり、承認済みProfileを伴う署名Bridgeでは合成itemのCRUD／Cleanupが成功している。Appleの[macOS Keychain技術文書](https://developer.apple.com/documentation/technotes/tn3137-on-mac-keychains)も、Data Protection Keychainのaccess groupを署名EntitlementとProvisioning Profileから構成すると説明する。これらは配布Runnerの不足を示す強い根拠だが、今回のBridgeの内部OSStatusまでは確定していない。

依存Ticketは受入済み。Runner Worktreeの本Ticket Write Scopeは既存C2／12-05差分と非重複で、C6のControl Plane Test Scopeとも非重複。現Hostで読めるProvisioning Profile 2件に`app.awop.runner`一致はなく、実Keychain受入には対応Profileの提供または別の承認済み署名Contextが必要である。Workerは既存配布契約と安全な静的／合成Testを進め、Profileを推測生成しない。実署名・Keychain GateはCoordinatorが承認済みContextで行い、Appleへの接続・送信は別途明示許可を要する。

## Coordinator追加確認（2026-09-24）

利用者が指定した既存Provisioning Profileを読み取り専用で復号した。Profileは有効期限内で、局所署名Copyと同じTeamに属し、application identityとKeychain groupを含む。ただし`app.awop.runner`を許可せず、ワイルドカードでもない。このProfileをRunner配布物の署名入力に使わない。別のRunner対応Profileの有無を利用者へ確認中であり、WorkerはProfile値、Team ID、CredentialをReportや差分へ含めずにSource／合成Test範囲を進める。

利用者が続けて指定した別の既存Profileも読み取り専用で確認した。有効期限内で局所署名Copyと同じTeamだが、`app.awop.runner`を許可せず、ワイルドカードでもない。二つの候補をRunner配布物へ流用しない。Runner対応Profileの作成・ImportやApple Developer Portal操作は本TicketのWorker Scopeに含めず、必要な固定Bundle／Entitlement契約をWorkerの差分とReportで確定してから外部入力を再評価する。

利用者が新たに用意したRunner用Developer ID Profileを読み取り専用で確認した。有効期限内で、`app.awop.runner`のapplication identity、同じTeamと既存Developer ID Application署名Identityを確認した。KeychainのProfile許可はTeam prefixのワイルドカード1件で、固定Runner groupを含む。Apple TN3125はProfile側のワイルドカード許可を認める。一方、attempt-01の実装はProfile側でも固定groupとの完全一致のみを要求するため、この有効Profileを拒否する。署名Entitlementは固定Runner groupだけに限定したまま、Profileの許可判定だけをAppleの形式に合わせて修正する。実Keychain／C6 Gateは未実施。

attempt-02のReportを回収し、Profile側ワイルドカード許可と署名Entitlement固定値の差分・合成Testを確認した。Coordinatorは固定C5配布物から隔離Copyを作り、利用者提供のRunner対応Profileと既存Developer ID Application署名IdentityでAppleへ送信せず局所署名した。App／Bridgeに同じ固定Entitlementを付け、ProfileをAppへ埋め込むとdeep strict署名検証は成功するが、Bridge単体の実行はSIGKILLで応答せず、Keychain Probeに入れなかった。BridgeをApp直下の`Contents/MacOS`へ移しても同じだった。さらに隔離CopyでBridgeを独立したApp形式Bundleへ収め、同じ固定identityのProfileをそのBundleにも埋め込み、内側から署名するとdeep strict署名検証とBridge起動が成功した。無作為の合成itemに対する事前`not-found`、save／get値一致／delete／事後`not-found`を確認した。対象item以外は操作していない。現実装はBridge自身のProfile配置とBundle境界が不足するため、R2は受け入れず同じTicketで修正する。C6実Route GateとApple notarizationは未実施。

attempt-03のReportを回収し、WorkerのBridge App形式Bundle／固定runtime path／二つのProfileと署名突合の差分を確認した。Workerの対象Unit 13件、Integration 3件、Typecheck、Native Build、未署名Bundle build／verify、差分checkは成功した。Coordinatorは同じRunner Worktreeから未署名配布物を永続引渡し先`implementation-tasks/acceptance-artifacts/AWOP-05-11/awop-runner-c6-r2-attempt-03/`へ生成し、利用者提供の対応Profileと既存Developer ID Application identityで隔離Copyを局所署名した。Appleへ接続せずtimestampなしで署名し、App／Bridge Bundleの埋込みProfileと固定Entitlementが一致、deep strict署名検証が成功した。実macOS user contextの無作為合成itemで事前`not-found`、save `ok`、get値一致、delete `ok`、事後`not-found`を確認した。対象item以外は操作していない。局所署名CopyのArchive SHA-256は`290ef57ba7f9d326466794c65ba76bb504095a5cc57c2c57aa08b0edd01d9007`で、同じ引渡し先の`signed-local/`に保持する。C6 Fixtureは旧Bridge Pathを参照するため、同TicketのFixture修正と実Route GateまでR2は`IN_PROGRESS`に保つ。Apple notarizationと公開配布は未実施。

## Coordinator Acceptance（2026-09-24）

C6 attempt-13以降の同じ局所署名済みBridgeでは、合成Keychain itemの保存、Runner登録Stateの永続化、有効Pairing Code登録のHTTP 200を確認した。C6 attempt-36の実GateはSession、claim、Result Routeまで到達しており、R2のKeychain／登録停止は再発していない。R2の4 Pathの実差分、固定identityとProfileのfail-closed否定系、対象Unit 13件・Integration 3件、Runner Typecheck、Native／配布Buildとverify、deep strict局所署名、合成itemの対象限定cleanup、差分checkを確認した。Runner RepositoryにはLint script・設定がなく、対象ESLint直接実行も設定欠落で開始できないため、Lintは実施不能として記録し、Typecheck／対象Testを確認した。C6全体のTask実行と再接続はR2の受入に含めない。本Ticketは受入可能と判定する。
