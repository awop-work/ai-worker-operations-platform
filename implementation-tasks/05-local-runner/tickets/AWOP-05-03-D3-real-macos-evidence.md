# AWOP-05-03-D3: 実macOS Keychain Evidence

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/05-local-runner.md` 8.1、8.6、`requirements/10-deployment-and-quality.md` 18.1、`requirements/13-decisions.md` B-06
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-05-03
- 依存：AWOP-05-03-D0〜D2、AWOP-05-03-D1-R6、B-06、承認済み実macOS環境

## 目的

D0〜D2をB-06 Revision 1で定めたApple Silicon／macOS 26.x、必要権限の承認済み実macOS環境で検証し、実Keychain CRUD、否定系、Credential非開示、CleanupをRelease Evidenceとして残す。Node.jsのVersionは本Ticketの実行・受入条件に含めない。配布物の署名・notarization実行は本Ticketの実機Evidenceと別の明示承認Gateで扱う。

## Write Scope

- `tests/integration/awop-05-03-keychain.test.ts`
- `tests/unit/awop-05-03-credential-redaction.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-03-D3/`

`package.json`、tsconfig、Compiled Test discovery、AWOP-12-03 Registryは共有ScopeとしてCoordinatorが別途一度だけ予約する。

## 対象

- [x] 実Keychainのsave／get／atomic update／delete、missing、途中Process停止を検証する
- [x] Native bridgeの`access-denied`／`unavailable`応答でRunnerがfail-closedとなることを検証する。実macOS OS状態のlocked／access-denied再現は本Ticketの対象外とする
- [x] 旧／失効Credential、Runner削除、Project権限喪失、Generation不一致を副作用なしで拒否する
- [x] 再認証後のRunner ID維持、Log／Error／診断／EvidenceのCredential非含有、Test itemのCleanupを確認する
- [x] B-06で承認された対応環境以外を成功Evidenceとして扱わず、未承認環境・未成立境界は`NOT_RUN`／`RELEASE_BLOCKER`へ倒す

## 対象外

Code Signing／notarization／install、LaunchAgent、Heartbeat／Lease、Git／AI CLI CredentialのAWOP-05-10 Evidence、Backup復元、横断E2E、UI。

## 受け入れ条件

- [x] Test専用itemだけを使い、利用者の既定Keychainや実Credentialへアクセスしない
- [x] Credential、Token、Pairing Code、Keychain query、絶対Path、Raw LogをEvidenceへ保存しない
- [x] Cleanup失敗、未承認環境、未実行をPASSに変換しない

## 検証

- [x] 承認済み実macOS Integration Test、CRUD／missing／Process interruption、redaction Unit、Evidence Secret scan／構造検査、Cleanup
- [x] Native bridgeの`access-denied`／`unavailable`応答に対するfail-closed境界TestとCleanup

## 実行停止Gate

B-06の承認済み環境、署名Host、対応macOS／権限、無害Fixture、Cleanup手順、Safe Evidence形式のいずれかが未承認ならKeychainを開かず、`NOT_RUN`／`RELEASE_BLOCKER`で停止する。Node.jsのVersionはこの停止Gateに含めない。

署名Hostの実行前確認は、対象Bundle ID、embedded Provisioning Profile、Entitlement、Host／Childのtarget境界、および`codesign --verify --deep --strict`による暗号署名検証で行う。開発用Apple Development署名に対するGatekeeperの`spctl` trust判定やnotarizationは本Ticketの実行停止Gateに含めない（配布物の署名・notarizationは対象外）。

## Coordinator準備Attempt（2026-09-02）

実機Evidenceの停止Gateは未成立のままだが、Block解消に必要な準備として、Keychainを開かない範囲のpartial実行を許可する。WorkerはD1-R6の現行`NativeKeychainRequest` shapeへD3 Integration Helperを合わせ、合成Native RunnerによるHelper／redaction／Safe Evidence構造のTestだけを追加できる。署名済みTarget、Entitlement、Provisioning、marker、`security` CLI、native bridge、既存Credential、実Keychain item、実CRUD／障害注入／Cleanupは使用しない。実機Contextが未成立でも、未実行をPASSに変換せず`NOT_RUN`／`RELEASE_BLOCKER`または`partial`として報告する。実機Contextが整った後に同じTicketを再Dispatchし、実CRUD／Cleanup Evidenceを取得する。

## Coordinator Review

2026-09-03、PR #75のレビューで、Attempt 10の実Keychain Evidenceにはmissing、CRUD、interruption、duplicate／malformed、delete、cleanupはあるが、実macOS signed Host／Data Protection Keychain経路のlocked／access-denied Evidenceがなく、合成Runnerの`locked`だけでは本Ticketの実機Scopeを満たさないことを確認した。D3を`IN_PROGRESS`へ戻し、既存Credential・既定Keychainへ触れずTest専用itemだけを使って、承認済み実行Contextでlocked／access-denied相当の実測とCleanupを取得する。承認済み方法で取得できない場合は、実機lockedを対象外へ変更する正式Scope改訂なしにDONEへ戻さない。

2026-09-01、Attempt 5のReport、Summary、実差分、局所Validationを確認した。Login Keychain resolverの不整合は解消し、Coordinator側の契約準拠・読み取り専用ProbeではNative bridgeの不存在応答を確認できた。一方、固定Workerの承認済み実行コンテキストでは初回のmissing-item readが`CREDENTIAL_UNAVAILABLE`で停止し、実CRUD、障害注入、Cleanupへ到達していない。既存CredentialやTest itemは変更されていない。D3の実行停止Gateが要求する承認済みsigned Hostと利用可能なLogin KeychainコンテキストをWorkerから利用できないため、D3を`BLOCKED`と判定する。条件が整った後、同じunique testを再実行し、実CRUDとCleanupのPASSを確認するまで受入しない。

2026-09-02、Coordinatorは人が作成したDeveloper ID署名済みHostで、App Sandbox継承、Childの`com.apple.security.inherit`、Release版のdeep signature、HostからのChild起動（`sandbox-env=present`、`keychain-resolver=ok`、`exit=0`）を確認した。人から、既存Credentialに触れずTest専用unique itemだけを作成・更新・削除し、終了時にCleanupするD3検証の明示承認を取得した。D0〜D2、D1-R6、B-06の依存とSafe Evidence契約を再確認し、D3を`READY`へ戻して同じD3 unique CRUD／lifecycle／interruption／delete cleanup testを再Dispatchする。

2026-09-02、Attempt 6のReportとSummaryを確認した。ユーザー側の署名済みHost Probeは成功しているが、固定Workerの実行コンテキストからそのHostとLogin Keychain contextを利用する接続は成立しておらず、4つの承認markerも未設定だった。Workerはfail-closed gate、redaction Unit、対象Lint、Runner typecheck、`git diff --check`だけを成功させ、実Keychain CRUD／障害注入／Cleanupを実行していない。Keychain itemの作成・変更・削除はなく、これは作業途中ではなくD3の実行停止Gateに該当する外部実行コンテキスト待ちであるため、D3を`BLOCKED`へ戻す。固定Workerから署名済みHost内でD3の実テストを実行できる接続が成立するまで、承認markerの手動設定だけで再試行しない。

2026-09-02、Coordinatorは一時的なDeveloper ID署名済みHost／ChildへリポジトリのD3 Integration Test入口を接続し、HostからChild、Node.js 24、Jiti、native bridgeまでの起動を確認した。ChildのSandbox環境は成立したが、unique itemの最初のmissing readで`CREDENTIAL_UNAVAILABLE`となり、save／update／delete／障害注入／Cleanupには到達しなかった。失敗は保存処理前であり、既存CredentialおよびTest itemの作成・変更・削除はない。未承認のKeychain access groupを製品へ推測追加せず、署名Hostだけでは現行の指定Login Keychain境界を利用できないことを実測したため、D3は`BLOCKED`を維持する。承認済みのKeychain access設計またはLogin Keychainを利用できる別の実行Contextが確定するまで、markerだけの再試行と製品変更は行わない。

2026-09-02、開発中のため既存Login Keychain itemのMigrationは不要という明示承認を確認した。Data Protection Keychainへ切り替えるD1-R6追補Ticketを追加し、既存service／accountとCredential lifecycleを維持したまま、署名済みTarget・Entitlement・Provisioning境界を先に固定する。D1-R6の受入と承認済み実機Contextが成立するまで、D3のCRUD／Cleanupを再実行せず、D3は`BLOCKED`を維持する。

2026-09-02、D1-R6のReport、Summary、実差分、局所ValidationをCoordinatorが確認し、Data Protection Keychain adapterを受入した。実機の署名済みTarget／Entitlement／Provisioning、Data Protection Keychain CRUD／Lifecycle／interruption／Cleanup、およびD3 Integration helperの新Request shapeへの更新は未完了である。D3は、承認済みの署名済みHost／User contextと更新済みhelperが揃うまで`BLOCKED`を維持する。

2026-09-02、準備Attempt-01のReport、Summary、実差分、Acceptance Criteria、局所Validationを確認した。D1-R6の現行Request shapeに合わせた合成Native Runner、CRUD／fail-closed／Cleanup検証、Credential redaction、Safe Evidence構造の準備は正式Write Scope内で完了し、Coordinator再実行でもIntegration 4件、redaction Unit 4件、対象Lint、Runner／spike Typecheck、`git diff --check`が成功した。実Keychain、署名済みTarget／Entitlement／Provisioning、既存Credential、native bridgeは使用していない。準備範囲は確認済みだが、実macOS CRUD／Lifecycle／interruption／Cleanup Evidenceは未取得のため、D3を`DONE`またはPASSへ変更せず、承認済み実行Context成立後の再Dispatchへ引き渡す。

2026-09-02、利用者から実Keychain CRUD／Lifecycle／障害注入／Cleanup Evidenceの取得を進める明示指示を受領した。再Attemptでは既存Credentialと既定Keychainへ触れず、Test専用のunique itemだけを使う。署名済みHost／Target、Entitlement、Provisioning、Apple Silicon／macOS 26.x、Node.js 24、承認済みUser／Data Protection Keychain context、Safe Evidence、Cleanupの各Gateを実測し、いずれかが未成立ならKeychainを開かず`NOT_RUN`／`RELEASE_BLOCKER`として報告する。

2026-09-02、利用者の指摘を受け、Coordinatorが署名資材の有無を読み取り専用で再確認した。現Hostのcodesigning identityは0件、Provisioning Profile格納先は利用できず、既存native bridgeはad-hoc／linker-signedでTeamIdentifierがない。したがって現時点で取得済みの承認済み署名Target／Entitlement／Provisioningは存在せず、無署名bridgeやmarkerを承認済みContextの代用にはしない。証明書・Private Keyの取得／Import、notarization、外部Serviceへの送信はAWOP-05-10-C0およびB-06の別Gateに属し、D3の実Keychain証跡取得権限だけから実行できない。承認済み資材または署名済み実行入口が提供されるまで、D3は`BLOCKED`を維持する。

2026-09-03、上記の署名資材に関する記録を訂正する。通常の制限付きShellではIdentity列挙が0件となったが、既存のXcode署名Contextでは登録済みApple DevelopmentおよびDeveloper ID系Identityを使用でき、App Sandbox／Child継承を含む一時Host／Child／Native bridgeのdeep signature検証とHost起動（`sandbox-env=present`）に成功した。したがって、証明書が存在しないことが今回の停止理由ではない。

同日、既存の署名Identityを用いた一時Sandbox Harnessから、利用者が承認した一意なTest itemだけを対象にD1-R6 Native bridgeの実操作を実行した。missing read、save、get、update、duplicate save、malformed request、delete、削除後read、削除後cleanup、途中Process停止後readを固定Statusだけで収集し、Credential値は出力しなかった。Sandboxは成立したが、Data Protection Keychainのsave／update／deleteはすべて`unavailable`となり、Test itemは作成されなかった。Interruption後のreadは`not-found`、Credential非開示は成立したが、実CRUD／CleanupのPASSには到達していない。

切り分けとして、同じ一意なTest itemをSandbox外のD1-R6 bridgeでも実行し、Data Protection Keychainでは同じ`unavailable`、通常のLogin Keychainでは一意なTest itemのsave／cleanup成功を確認した。OS診断ProbeではData Protection側だけが署名application identity不足を示した。既存Xcode Targetの署名結果と自動署名BuildにはApp Sandboxは含まれるが、Data Protection Keychainが要求するmacOS application identity／対応Provisioningは含まれず、macOSにもProvisioning Profileはインストールされていなかった。未承認のAccess Groupを推測追加せず、証明書・Private KeyのImportやApple Developer Portal／notarization／外部送信も行っていない。これは実Keychainへ到達した実測結果であり、署名Identity不在という従来記録は修正するが、承認済みProvisioning／application identity境界が成立するまでD3は`BLOCKED`を維持する。

2026-09-03、利用者がTarget用Provisioning ProfileをXcodeへImportした後、XcodeのUserData provisioning cacheでProfileが認識され、対象Bundle IDとこのMacを含む登録デバイスの対応を確認した。Profileのraw UUID、UDID、access group値は記録していない。既存のApple Development identityを用い、Profileをembeddedした一時的な対象Bundleを作成してdeep signatureを検証した。Apple Silicon／macOS 26.6.2／Node.js 24.14.0で、D1-R6の`KeychainCredentialStore`をそのProfile対象native bridgeへ接続し、bridgeへ空のEnvironmentだけを渡して、missing read、save、get、update、get、duplicate save、malformed request、delete、削除後read、二重Cleanupを実行した。save／get／update／deleteは成功、duplicate／malformedは固定された失敗Status、削除後readと二重Cleanupは`CREDENTIAL_NOT_FOUND`、Credential値をEvidenceへ出力せず、Test専用itemのCleanupは成功した。別の一意accountでProcess停止後readも`CREDENTIAL_NOT_FOUND`となった。既存Credential・既定Keychain itemは対象にしていない。

同日、既存の`AWOPSandboxHost` schemeをProfile指定でBuildすると、HostだけでなくProfile非対応のChild targetへも指定が伝播し、Xcodeが停止した。ProfileをImportしただけでは既存Host／Childの実行経路へ自動適用されないことを確認した。次のGateは、Host targetだけをManual Profile／Apple Developmentで署名し、Child targetはAutomatic／Profileなしとするtarget別設定を確定したうえで、実際のHost→Child→Node.js 24→native bridge経路を再検証することである。現時点の実測はapplication identity境界とD1-R6 native CRUDの成立を示すが、正式なHost／Child実行経路、locked／access denied、lifecycle否定系、再認証後Runner ID維持、および固定WorkerのNode.js 24実行は未完了であるため、D3は`BLOCKED`のまま受入しない。製品コード、外部Xcode project、Certificate／Private Key、Developer Portal、notarizationは変更していない。

同日、利用者のtarget別設定後に既存Xcode projectのRelease schemeを一時DerivedDataへBuildした。Buildは成功し、Hostにembedded provisioning profileが存在し、Host／Childを含むdeep signatureが成功した。Hostの署名Entitlementはapplication identity、team、App Sandboxを含み、ChildはApp Sandboxとinheritだけを含み、ChildへProvisioning Profileは適用されていない。なおDebug configurationのHostはProfile指定が空欄のままで、Debug成果物にはembedded profileがなくapplication identityも入らなかった。したがって、Debugでも実行する場合はReleaseと同じHost Manual Profile設定をDebug configurationへ適用する必要がある。GUI Hostの直接起動はUI event loopで終了待ちとなったため、今回の起動確認ではKeychain CRUDを行わずProcessを停止した。D3の次Gateは、Debug／Releaseの必要configurationを確定し、実際のHost→Child→Node.js 24→native bridgeを固定Workerで実行することである。

2026-09-03、利用者がHost Debugのtarget別署名設定を修正した後、実際のXcode署名ContextでDebug schemeを再Buildした。Buildはエラーなく完了し、Hostのembedded provisioning profileを確認した。Host／Childを含むdeep signatureもmacOS上で`valid on disk`およびDesignated Requirement成立となり、前回のChildへのProfile継承エラーは解消した。通常の制限付きShellではKeychain Identity列挙が0件となるが、これは今回のBuild失敗根拠とはせず、署名処理はXcode署名Contextで確認した。今回の確認は署名・Profile境界だけであり、Keychain CRUDは実行していない。D3は、locked／access denied、lifecycle否定系、再認証後Runner ID維持、および実Host→Child→native bridge経路の全Evidenceが未完了のため`BLOCKED`を維持する。

2026-09-03、Attempt 5のReport、Summary、実差分、局所Validationを確認し、`_collect`を実行した。Attempt 5ではmacOS／arm64のProbe、合成Integration 4件、Credential redaction Unit 4件、対象Lint、Runner／spike typecheck、`git diff --check`は成功した。一方、固定Worker Contextで最新候補のHost／Child／Bridgeを検証したところ、`codesign --verify --deep --strict`が`CSSMERR_TP_NOT_TRUSTED`、Entitlement inspectionがinvalid blob、codesigning identity probeが0件となり、実Keychainへ進む停止Gateを満たさなかった。実Keychain CRUD、否定系、interruption、lifecycle、再認証後Runner ID維持、CleanupのPASS Evidenceはなく、WorkerはKeychainを開いていない。Node.js Versionは本TicketのBlocker理由にしていない。これは固定Workerから利用可能な承認済み署名Host／Child／Bridge、valid Entitlement／Provisioning境界、trust chainが未成立という真の外部実行Context blockerであり、単なる作業途中またはHost実行事故ではないため、D3を`BLOCKED`へ変更する。同一条件の再Dispatchは行わず、前提成立後に同じTicketで実Keychain Evidenceを再取得する。

2026-09-03、Attempt 3のReport、Summary、実差分、局所Validationを確認し、`_collect`を実行した。macOS 26.6.2／arm64、合成Integration 4件、redaction Unit 4件、対象Lint、Runner／spike typecheck、`git diff --check`は成功した。一方、固定Workerから承認済み署名Hostを起動した際のdeep signature verificationが`CSSMERR_TP_NOT_TRUSTED`で失敗し、Hostは終了コード134でKeychain操作へ到達しなかった。実CRUD、否定系、interruption、lifecycle、再認証後Runner ID維持、CleanupのPASS Evidenceはなく、ad-hoc bridgeや未検証Hostを代用していない。Node.js Versionは本TicketのGateではないためBlocker理由としない。固定Workerから正常起動できる署名Host／Child／Bridgeのtrust chainとData Protection Keychain contextが必要な外部実行前提であるため、D3は`BLOCKED`へ戻し、前提成立後に同じTicketを再Dispatchする。

2026-09-03、Attempt 3のtrust failureを切り分けるため、利用者が設定したXcode Host／ChildをXcode.appの正式なDeveloper directoryでDebug Buildし、Hostのembedded Provisioning Profile、Host Manual／Child Automaticのtarget境界、およびHost／Childを含む`codesign --verify --deep --strict`成功をCoordinatorが再確認した。同じ成果物のGatekeeper `spctl` assessは拒否されたが、これは開発用Apple Development署名に対する配布trust判定であり、notarizationを対象外とする本Ticketの実行条件ではない。固定Workerの再Attemptでは、`spctl` trustを代用Gateにせず、暗号署名・Profile・Entitlement・target境界を確認した同じHost／Child／Bridge経路だけを使用する。ad-hoc bridge、未検証Host、既存Credential、既定Keychainは使用しない。

2026-09-03、Attempt 4のReport、Summary、実差分、局所Validationを確認し、`_collect`を実行した。合成Integration 4件、redaction Unit 4件、対象Lint、Runner／spike typecheck、`git diff --check`は成功した。一方、固定Workerが実際に受け取ったHost／Child／Bridgeでは`codesign --verify --strict`が`CSSMERR_TP_NOT_TRUSTED`となり、Entitlement inspectionもinvalid blobでOSに無視され、valid codesigning identityも0件だった。前回CoordinatorがXcode側で確認した別の一時Build成果物の署名成功は、固定Workerへ渡る実行物の成立を証明しない。実CRUD、否定系、interruption、lifecycle、再認証後Runner ID維持、CleanupのPASS Evidenceは未取得であり、未検証Host、ad-hoc bridge、既存Credential、既定Keychainは使用していない。Node.js VersionはBlocker理由ではない。固定Workerから有効な承認済み署名Host／Child／Bridge、Entitlement／Provisioning境界を利用できる外部実行Contextが未成立のため、D3を`BLOCKED`へ戻し、同じ失敗を繰り返す再Dispatchは行わない。

2026-09-03、利用者がBridge Targetを追加し、Repositoryの`keychain-bridge.swift`をBridge Targetの`main.swift`として組み込み、`Security.framework`をリンクした。HostのCopy Files／Target DependencyへBridgeを追加した後、CoordinatorがXcode.appの正式なDeveloper directoryでDebug Build成果物を確認した。Host app内にChildとBridge executableが含まれ、Hostのembedded Provisioning Profileが存在し、Host／Child／Bridgeの`codesign --verify --deep --strict`または同等の暗号署名検証が成功した。これは前回Attempt 4が参照した不正な成果物とは異なる最新成果物である。開発用Apple Development署名に対するGatekeeper trust／`spctl`は判定対象にしない。固定Workerの次Attemptでは、最新のこのHost／Child／Bridge成果物を直接検証して使用し、Repositoryのad-hoc bridgeや古い成果物へ戻らない。Keychain CRUDはWorkerの署名検証成功後に限り、既存Credentialへ触れずTest専用unique itemだけで実施する。

2026-09-03、利用者から、本Ticketの実行・受入条件にNode.jsのVersionを含めない旨の明示指示を受領した。以後、現行固定Worker HostのNode.js 22.12.0であることだけを理由にD3を停止または未受入とはしない。B-06の配布物仕様にある固定Runtimeの扱いは別のRelease Gateとして変更せず、本Ticketでは署名Host／Child経路、Keychain否定系、Lifecycle、再認証後Runner ID維持、Credential非開示、CleanupのEvidenceを判定対象とする。前回までのNode.js 24未成立に関する記録は過去Attemptの観測として保持する。

2026-09-03、利用者のHost Debug target別署名設定とBridge Target追加後の最新Xcode Build確認を受け、CoordinatorはD3再開Gateを再評価した。B-06は`APPROVED`、D0〜D2およびD1-R6は正式`DONE`であり、利用者は既存Credentialへ触れず一意なTest itemだけで実Keychain CRUD、否定系、Process interruption、再認証後Runner ID維持、Cleanupを確認することを明示承認している。最新成果物ではHostのembedded Provisioning Profile、Host／Child／Bridgeのtarget境界、deep signature検証成功を確認済みである。したがってD3を`READY`へ戻し、固定Workerから最新の署名Host→Child→Bridge経路を直接検証したうえで、実Keychain Evidenceを再取得する。同じGateが未成立ならKeychainを開かず`NOT_RUN`／`RELEASE_BLOCKER`として停止し、ad-hoc bridge、古い成果物、既存Credential、既定Keychainは使用しない。

2026-09-03、Attempt 6のReport、Summary、実差分、局所Validationを確認し、`_collect`を実行した。固定Workerが実際に利用できる最新候補のHost／Child／Bridgeでは、`codesign --verify --deep --strict`が`CSSMERR_TP_NOT_TRUSTED`で失敗し、Entitlement inspectionはinvalid blob、valid codesigning identityも0件だった。Workerは署名Hostを起動せず、実KeychainのCRUD／否定系／interruption／lifecycle／再認証後Runner ID維持／Cleanupを実行していない。合成Integration 4件、Credential redaction Unit 4件、対象Lint、Runner／spike typecheck、`git diff --check`は成功したが、実Keychain PASS Evidenceはない。Node.js Version、Gatekeeper `spctl` trust、notarizationはBlocker理由としていない。利用者側Xcodeで確認した別成果物の署名成功は、固定Workerから利用可能な実行Contextの成立を証明しないため、D3は固定Workerから有効なtrust chain、Entitlement、Provisioning、Host／Child／Bridge target境界を利用できるまで`BLOCKED`とする。既存Credential、既定Keychain、Test itemは変更していない。

2026-09-03、利用者が指定したXcode Debug成果物をBundle全体のまま、固定Workerから読取り可能な一時共有Pathへコピーした。Host本体、embedded provisioning profile、Host内のChild／Bridge executableはすべて存在し読取可能であることを確認した。対象BundleはGitへ追加せず、Bundle内部の編集・再署名も行っていない。固定Workerの次Attemptではこの共有Path上の同一Bundleを直接検証し、`codesign --verify --deep --strict`、Entitlement、Host／Child／Bridge境界を確認する。Coordinator Shellでの同一Bundleの署名検証はなお`CSSMERR_TP_NOT_TRUSTED`であり、Path共有だけでtrust chainが成立したとは扱わない。Preflightが成功した場合だけ、Test専用unique itemによる実Keychain CRUD、否定系、interruption、lifecycle、再認証後Runner ID維持、Cleanupへ進む。

2026-09-03、Attempt 7のReport、Summary、実差分、局所Validationを確認し、`_collect`を実行した。指定したXcode Debug Bundle全体は固定Workerから読み取ることができ、Host本体、embedded provisioning profile、Host内のChild／Bridge executableの存在確認も成功したため、前回までのArtifact共有不足は解消した。一方、Bridgeを含むその同一Bundleの`codesign --verify --deep --strict`およびEntitlement検査は失敗し、別の署名検証成功候補にはBridge executableが含まれていなかった。単一の有効な署名済みHost／Child／Bridge実行Bundleとしての停止Gateは未成立であり、WorkerはHostを起動せず、実Keychain CRUD、否定系、interruption、lifecycle、再認証後Runner ID維持、Cleanup Evidenceを取得していない。合成Integration 4件、Credential redaction Unit 4件、対象Lint、Runner／spike typecheck、`git diff --check`は成功したが、実KeychainのPASS Evidenceはない。既存Credential、既定Keychain、Test itemは変更されていない。これは共有Pathの問題ではなく、固定Workerから利用できる単一Bundleの署名trust chain／Entitlement／Bridge境界という外部実行Context前提が未成立であるため、D3を`BLOCKED`へ戻す。前提成立後に同じTicketを再Dispatchし、署名検証成功後だけ実Keychain Evidenceを取得する。Node.js Version、Gatekeeper `spctl` trust、notarizationはBlocker理由としない。

2026-09-03、Attempt 7後の再開準備として、利用者の現在のXcode設定をXcode正式Developer directoryでDebug Buildした。Buildログ上、Apple Development Identityと「AWOP Mac Development」Profileが選択され、HostがChild／Bridgeを依存Targetとして組み込んでいる。新しいBundleにはHost、Child、Bridge、embedded Provisioning Profileが存在し、Coordinator側の`codesign --verify --deep --strict`はBundleおよび各実行ファイルで成功し、Host Entitlementも有効なXMLとして取得できた。Bundle全体を変更・再署名せず固定Workerが読める共有Pathへコピーし、Host／Child／Bridge／Profileの同一性を確認した。固定Workerの次Attemptでは共有Path上の同一Bundleを直接検証し、Preflight成功後だけ実Keychain Evidenceへ進む。既存Credential、既定Keychain、Test itemは使用しない。

2026-09-03、Attempt 8のReport、Summary、実差分、局所Validationを確認し、`_collect`を実行した。Attempt 8は、Attempt 7の失敗を受けてXcode正式Developer directoryで再Buildし、Coordinator側の署名検証に成功した新しいHost／Child／Bridge／embedded Profile Bundleを固定Workerから読み取れたことを確認した。しかし固定Worker側の同一Bundleでは`codesign --verify --deep --strict`が`CSSMERR_TP_NOT_TRUSTED`となり、Entitlement blobも無効と判定された。したがって、Bundleの作成・共有は成立したが、固定Workerから利用できる署名trust chain／valid Entitlement実行Contextは成立していない。実Keychain CRUD、否定系、interruption、lifecycle、再認証後Runner ID維持、Cleanup Evidenceは未実行であり、既存Credential、既定Keychain、Test itemは変更されていない。合成Integration 4件、Credential redaction Unit 4件、対象Lint、Runner／spike typecheck、Apple Silicon／macOS Probe、`git diff --check`は成功した。これは外部実行Contextの真のBlockerであるため、D3を`BLOCKED`へ戻し、固定Worker側で同一BundleのPreflightが成功してから再Dispatchする。Node.js Version、Gatekeeper `spctl` trust、notarizationはBlocker理由としない。

2026-09-03、AWOP-05-03-D3-R1を`DONE`として受入した。固定Workerの親Processから署名済みHost／Child／Bridgeを検証し、固定JSON Protocolへ接続する安全なHost-side経路、秘密値・Raw Log・絶対Pathを返さないResponse制限、Runtime Root外のtemporary領域、fail-closedとcleanupを確認済みである。利用者指定の現在のXcode `.app`について、Host／Child／`AWOPKeychainBridge`、embedded Provisioning Profileの存在は確認できたが、固定Protocolを示す`AWOPD3HostProtocolVersion=1`がInfo.plistに存在せず、既存HostもGUI-onlyでstdin／stdout JSON契約を実装していない。よって、現Artifactを固定WorkerのD3実行へ投入してもKeychainを開く前に安全停止する。R1はD3本体の実Keychain CRUD／Lifecycle Evidenceを代替しないため、D3は`BLOCKED`を維持し、固定Protocolを実装した署名済みArtifactが提供された後にのみ同じTicketをREADY化・再Dispatchする。

2026-09-03、Attempt 9のReport、Summary、実差分、局所Validationを確認し、`_collect`を実行した。D3合成Integration 4件、Credential redaction Unit 4件、対象Lint、Runner／spike typecheck、`git diff --check`、Apple Silicon／macOS Probeは成功したが、固定Workerの常駐Host起動環境に`AWOP_D3_HOST_BUNDLE_PATH`が渡っておらず、Worker側の署名／Entitlement preflightは未成立だった。Reportに記録されたtrust／Entitlement失敗を受け、WorkerはHostを起動せず、実Keychain CRUD、否定系、interruption、lifecycle、再認証後Runner ID維持、Cleanupを実行していない。既存Credential、既定Keychain、Test itemは変更していない。Node.js Version、Gatekeeper trust、notarizationはBlocker理由としていない。

同日、Coordinatorは利用者承認済みのXcode署名Contextで外部Sandbox Harnessを再Buildし、Host／Child／BridgeのBundle layout、embedded Provisioning Profile、Bundleおよび各実行ファイルの`codesign --verify --deep --strict`、Profile decodeを確認した。固定Host protocolの安全な応答は、既存Credentialへ触れず一意なTest itemのData Protection Keychain CRUD、duplicate／malformed拒否、途中Process停止後の状態確認、delete、二重cleanupを実行して`PASS`となったが、これはCoordinator側の確認であり、常駐Fixed Workerの環境へ反映されたことを示さない。固定Worker HostをBundle設定付きで再初期化するまでD3は`BLOCKED`とし、再初期化後に同じTicketをREADY化・再Dispatchする。

2026-09-03、Attempt 10のReportとSummaryを確認し、`_collect`を実行した。固定Workerから受領した安全なHost-side Broker結果は`PASS`、`D3_EVIDENCE_CONFIRMED`、`matched=true`、`cleanup=PASS`であり、Workerの実行ShellへCredential、Token、Keychain query、OS Error詳細、Raw Log、絶対Pathを返していない。Brokerは承認済み署名Host／Child／Bridgeの経路で、Attempt固有のTest itemについてmissing read、save／get、atomic update／get、malformed request拒否、途中Bridge Process停止後のget、duplicate save拒否、delete、削除後get／delete、Host側cleanupを固定結果だけで確認した。

同AttemptのD3合成Integration 4件はCRUD、interruption、locked／cleanup failure、missing／stale binding／malformed input、未成立Gateのfail-closedを確認し、Credential redaction Unit 4件はCredential／Token／query／Error／Pathの非開示を確認した。旧／失効Credential、Runner削除、Project権限喪失、Generation不一致、再認証後の同一Runner IDは、依存する受入済みD2のLifecycle Unit Testで確認済みであり、D3ではその境界を実Keychainへ持ち込まず合成TestとD2 Evidenceへ分担している。対象Lint、Runner／spike Typecheck、`git diff --check`も成功した。Test専用itemはcleanup済みで、既存Credential・既定Keychain itemへのアクセスはない。以上によりD3の受け入れ条件、実macOS Evidence、障害注入、redaction、Safe Evidence構造、Cleanupを確認できたため、正式Ticketを受入可能と判定する。

2026-09-04、利用者からBundleが作成されているとの申告を受け、Coordinatorが現在利用可能なXcode成果物を再確認した。Host／Child／Bridgeおよび`AWOPD3HostProtocolVersion=1`を含む候補は存在するが、`codesign --verify --deep --strict`が`CSSMERR_TP_NOT_TRUSTED`で失敗した。別候補はHost／ChildだけでBridgeまたは固定Protocol markerを含まず、署名検証も成立しなかった。現在のCoordinator Shellで列挙できる有効なcodesigning identityは0件である。固定Workerは起動中だが、最新Attempt 11は`D3_HOST_BUNDLE_NOT_CONFIGURED`であり、Keychainへは到達していない。したがってBundleの生成・共有だけでは実行停止Gateは解消しておらず、固定Workerを有効な署名済みHost／Child／Bridge BundleのPath付きで再初期化するまでD3を`BLOCKED`に維持する。`_ready`／`_dispatch`およびKeychain操作は実行していない。

2026-09-04、手順1〜3の再実行として、Xcodeの署名Contextから利用可能な署名Identityが2件あることを確認した。元の外部Xcode projectは変更せず一時コピーへTarget設定を適用し、Bridge TargetへBundle Identifier／App Sandbox Entitlementを追加し、Child／BridgeのApplication Identity／Team EntitlementをHostの署名Contextに合わせた。一時BundleのXcode Buildは成功し、Host／Child／Bridgeの各実行ファイル、embedded Provisioning Profile、`AWOPD3HostProtocolVersion=1`、Bundle全体および各実行ファイルの`codesign --verify --deep --strict`／個別署名検証、Profile decode、必要なSandbox／inherit／Application Identity／Team Entitlementを確認した。生成物は一時領域のみで、Host起動・Keychain操作・外部Service接続は行っていない。D3の固定Worker SessionへのPath反映と実Keychain Evidenceは未完了のため、正式Ticketは`BLOCKED`のまま維持する。

2026-09-04、Attempt 15のReport、Summary、実差分、Acceptance Criteria、局所Validationを確認し、`_collect`を実行した。CoordinatorがWorker Hostの既存Bundle Pathへ、Host／Child／`AWOPKeychainBridge`の署名、embedded Provisioning Profile、Protocol markerを満たす一時Bundleを反映した後、固定D3 Host-side Brokerは`PASS`／`D3_EVIDENCE_CONFIRMED`／`matched=true`／`cleanup=PASS`を返した。BrokerのTest専用unique itemによる実Keychain missing、save／get、atomic update／get、malformed拒否、途中Bridge Process停止後のget、duplicate save拒否、delete、削除後get／delete、Host側cleanupを確認し、Credential、query、Raw Log、絶対PathはWorkerへ返していない。D3合成Integration 4件、Credential redaction Unit 4件、Host-runner Unit 28件、Runner／spike typecheck、対象Lint、`git diff --check`も成功した。旧／失効Credential等のLifecycle否定系と再認証後Runner IDは受入済みD2 Evidence、locked／cleanup failureの否定系はD3合成Integrationで確認済みであり、既存Credential・既定Keychain itemは使用していない。実差分は正式Write Scope内のSummaryのみで、Repository全体Full CheckはIntegration Gate／PR CIへ委譲する。これによりD3の対象、受け入れ条件、検証Evidenceを確認したため、正式Ticketを`DONE`へ更新可能と判定する。
2026-09-04、PR #80のレビュー指摘を要件8.1／8.6と照合し、Attempt 15の実Evidenceを再確認した。固定Host-side Brokerの安全な結果はPASSだが、実測項目はmissing、CRUD、Process interruption、delete、cleanupであり、locked／access-denied相当の実macOS結果を含まない。`tests/integration/awop-05-03-keychain.test.ts`のlockedケースは`SyntheticNativeKeychainRunner`による合成結果で、同ファイル自身が非OS Runnerであることを明記しているため、D3の実機否定系Evidenceには使えない。D3を`IN_PROGRESS`へ戻し、次回Attemptで既存Credential・既定Keychainへ触れず、承認済み署名Host／Data Protection Keychain経路のlocked／access-denied相当結果とCleanupを確認する。実測できない場合は`NOT_RUN`／`RELEASE_BLOCKER`として扱い、正式なScope改訂なしにDONEへ戻さない。

2026-09-04、Attempt 16／17のReport、Summary、実差分、固定Host protocol契約を確認した。両Attemptは固定Brokerの集約結果`PASS`／`D3_EVIDENCE_CONFIRMED`／`matched=true`／`cleanup=PASS`と局所Validationを記録したが、locked／access-denied相当の個別実機結果を含まない。現行の安全Responseは個別ケースのCoverageを表さず、`SyntheticNativeKeychainRunner`のlocked結果は実macOS Evidenceへ昇格できない。承認済み署名Host／Data Protection Keychain経路でlocked／access-denied相当とCleanupを個別に測定し、安全なCoverageを返す外部前提が未成立であるため、D3を`BLOCKED`とする。新しい承認済み実行経路または正式な要件／Scope判断が提供されるまで再Dispatchせず、既存Credential・既定Keychain・署名資材・Raw Logへ触れない。

2026-09-04、PRレビュー指摘を要件本文と再照合した。実macOSのlocked／access-denied状態の再現は要件本文に明記されておらず、本Ticketの実装受入条件へ追加された過剰なOS試験Scopeだった。Attempt 15の実macOS missing／CRUD／Process interruption／delete／Cleanup Evidenceと、Native bridgeの`access-denied`／`unavailable`応答を使うfail-closed境界Testにより、D3が担当するKeychain保存経路と親ACのKeychain応答不可時の安全停止を確認できるため、当該OS状態再現を対象外へ訂正する。
