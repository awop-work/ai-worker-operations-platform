# AWOP-05-03-D1-R6: Data Protection Keychain adapter

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（D1設計・実装追補。標準10人日とは別枠）
- 対応要件：`requirements/05-local-runner.md` 8.1、8.6、8.7、`requirements/10-deployment-and-quality.md` 18.1、`requirements/13-decisions.md` B-06
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-05-03
- 対象Ticket：AWOP-05-03-D0、AWOP-05-03-D1
- 依存：AWOP-05-03-D0〜D1、AWOP-05-03-D1-R1〜R3、Data Protection Keychainへ切り替える方向の明示承認
- Group：AWOP-05-03
- Integration target：同一Repositoryの`main`（統合済みコミット：`326b7efcbbc47e67eb95501a98e7eb3500efde82`）
- Group Branch：`coordination/awop-05-03`（実装時のCoordinator所有Group Branch、Base `ab6866baeca66871c2f4a28a16c3203d0ad98654`。2026-09-02に`main`へ統合し、Branch／専用Worktreeは整理済み）
- 実装方式：単一Workerによる逐次実装。子TicketのBranch／Worktreeは追加せず、本Group Branch上で実行した

## 目的

開発中のため既存Login Keychain itemのMigrationや後方互換を追加せず、Runner Device CredentialのKeychain保存方式をData Protection Keychainへ切り替える。App Sandbox、同一macOSユーザー、User scope、iCloud同期なし、Exportなし、Credential非開示、既存のLifecycle結果を維持し、署名済み配布物で利用できるKeychain access設計をD3実機Evidenceへ引き渡す。

## Write Scope

- `src/local-runner/credential-contract.ts`
- `src/local-runner/keychain-credential-store.ts`
- `src/local-runner/native/keychain-bridge.ts`
- `src/local-runner/native/keychain-bridge.swift`
- `tests/unit/awop-05-03-credential-contract.test.ts`
- `tests/unit/awop-05-03-keychain-store.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-03-D1-R6/`（新規Summaryのみ）

`tests/integration/awop-05-03-keychain.test.ts`はBLOCKED中のD3が所有するため変更しない。署名・Provisioning Profile・Apple Developer Portal・notarization・配布物変更はAWOP-05-10側のGateで扱う。

## 対象

- [x] D0のLogin Keychain固定をData Protection Keychainの契約へ置き換え、同一ユーザー、User scope、iCloud同期なし、Exportなし、他ユーザー・System-wide daemon・root禁止を維持する
- [x] `security default-keychain`、Login Keychain path、`SecKeychainOpen`、`kSecUseKeychain`への依存を保存経路から除去する
- [x] Native bridgeをData Protection Keychainへ固定し、Access Groupまたは署名済みTargetのapplication identityを呼出側Request・環境変数・任意入力から受け取らない。Concreteな署名Target、Entitlement、Access Groupの対応は、未確認事項を含めてSummaryへ安全に記録した
- [x] service／account、Credential形式、save／get／atomic update／delete、安定した理由Code、Credential非開示を維持する
- [x] Login Keychainへのfallback、デュアル読み書き、Migration、既存itemの削除・移動を追加しない
- [x] D3が後続で実行できるよう、署名・Provisioning条件と実Keychain CRUD／Cleanupの未確認範囲を明確に引き渡す

## 対象外

- 既存Login Keychain itemのMigration、再Pairingへの自動切替、後方互換読出し
- `tests/integration/awop-05-03-keychain.test.ts`の実macOS CRUD／Lifecycle／interruption／Cleanup Evidence
- Credential lifecycle、Server認証、Pairing、Schema／Migration、Transport／Session、UI
- Apple Developer Portalの変更、証明書・Provisioning Profileの作成またはUpload、notarization、外部Service接続
- AWOP-05-10の配布物・install・LaunchAgent実装

## 受け入れ条件

- [x] StoreとNative bridgeがData Protection Keychainだけを対象とし、Login Keychain resolverや任意Keychain fallbackを持たない
- [x] Keychain access identityを固定Native bridgeと署名済みComponentの境界に限定し、Request、argv、File、Environment、Log、Error、Summaryから任意に変更できない構成にした
- [x] save／get／atomic update／deleteと、missing／lockedまたはaccess denied／Cleanup失敗を既存の安全な結果へ対応付ける
- [x] Credential、Keychain query、OS Error詳細、絶対Path、Access Groupの秘密値を外部結果・Log・Evidenceへ出さない
- [x] Migration、Dual-read／write、Login Keychainへのfallbackを実装していない
- [x] 変更Path内のUnit Test、Runner Typecheck、Native bridge Build、対象Lint、`git diff --check`が成功する
- [x] 署名・ProvisioningまたはData Protection Keychainの境界を確定できない場合、推測のEntitlementやmarkerで成功扱いにせず、D3をBLOCKEDのままにする

## 検証

- [x] Unit Test：Data Protection policy、Binding、Request shape、save／get／update／delete、missing／denied／malformed、非開示
- [x] `npm run typecheck:runner`
- [x] `npm run build:runner:compiled`または同等のNative bridge Build
- [x] 変更PathのLint
- [x] `git diff --check`
- [ ] 実機の署名済みData Protection Keychain CRUD／CleanupはD3で実行し、未実施をこのTicketのPASSに変換しない

## 実装メモ

Data Protection KeychainのAccess Groupは、署名済みTargetとProvisioning Profileで許可される固定設定として扱う。WorkerはTeam ID、Credential値、Provisioning内容、絶対PathをSummaryへ記録しない。Access identityをコード内の任意入力や環境変数で差し替えない。開発中のためMigrationは不要とし、既存のservice／accountとLifecycleの結果面を再利用する。Server／DBの変更や新規Packageは追加しない。

## 実行停止Gate

Data Protection Keychainの署名・Entitlement・Provisioning対応が確認できず、またはApp Sandbox内で安全なTarget境界を成立させられない場合は、Login Keychainへのfallbackや未承認のAccess Group追加を行わず、Coordinatorへ返す。D3の実macOS CRUD／Cleanupは本Ticket受入後に、承認済み署名環境で別途再実行する。

## Coordinator Review

2026-09-02、Attempt 2のReport、Summary、実差分、Formal TicketのWrite Scopeを確認した。Workerの変更は、contract、Store、Native bridge、D1-R6対象Unit Test、Summaryの範囲内に収まり、D3 Integration Testの既存変更はD3のScopeとして保持されている。Data Protection policy、固定service／account、固定Native bridge path、RequestからのKeychain path／Access Group／application identity除去、stdin-only・空Environment、SecItem APIのData Protection指定、既存のstable result mappingとCredential非開示を確認した。Login resolver、`security` CLI、`SecKeychainOpen`、`kSecUseKeychain`、Migration、Dual-read／write、既存itemの削除・移動は追加されていない。

Coordinator側でも対象Unit Test（6件・13件）、`npm run typecheck:runner`、変更PathのESLint、`git diff --check`を再実行し、すべて成功した。Workerが実行した`npm run build:runner:compiled`とcompiled native bridgeのstable `unavailable` probeもReport／Summaryで確認した。署名済みTarget、Entitlement、Provisioning、実macOS Data Protection Keychain CRUD／Cleanupは未確認のままであり、推測のEntitlement／Access Group／markerで成功扱いにしていない。この未確認範囲はD3およびAWOP-05-10へ引き渡し、D3の`BLOCKED`を維持する。
