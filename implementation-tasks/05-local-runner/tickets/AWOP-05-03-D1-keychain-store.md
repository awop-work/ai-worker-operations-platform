# AWOP-05-03-D1: Keychain Credential Store

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/05-local-runner.md` 8.1、8.6
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-05-03
- 依存：AWOP-05-03-D0、Keychain実装方式の承認

## 目的

D0のitem identityだけを使い、macOS Keychainへの保存、取得、atomic更新、削除をLocal Runnerの狭いAdapterとして実装する。

## Write Scope

- `src/local-runner/keychain-credential-store.ts`
- `src/local-runner/native/`（Native Keychain bridgeの実装・Runtime adapter）
- `tests/unit/awop-05-03-keychain-store.test.ts`
- Native bridgeのBuild／配布統合に必要な既存Build設定（必要な場合のみ）
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-03-D1/`（新規Summaryのみ）

## 対象

- [x] save／get／update／deleteとlocked／missing／access deniedの安全な結果を実装する
- [x] 更新中の部分値や中間状態を観測させず、失敗時は旧値または未成立の安全な状態だけを残す
- [x] Keychainが利用できないときは接続を開始せず、値を含まない解除手順を返す

## 対象外

expiry／renewal／revokeのPolicy、Runner ID再発行、Project認可、Transport／Session、実機Evidence、新規Native Package。

## 受け入れ条件

- [x] CredentialはKeychain以外に永続化しない
- [x] locked／missing／access deniedとCleanup失敗をfail-closedに扱う
- [x] Credential値、query、OS Error詳細をLog／Error／Summaryへ出さない

## 検証

- [x] Unit Test：fake／fault injectionによるsave／get／update／delete、二重更新、部分失敗、locked／missing、Cleanup失敗

## Coordinator決定

2026-08-31、CoordinatorがKeychain実装方式を承認済みとした。macOS標準の`/usr/bin/security` CLIを狭いAdapterから呼び出し、Credentialはargvへ載せずstdin経由で扱う。更新はCLIの既存item更新機能を使い、CredentialをKeychain以外へ永続化しない。新規Native bridge／Packageは追加せず、OS実機操作はD3のEvidence対象として残す。

2026-09-01、PR #57の再レビューとApple SecurityTool公開実装の確認により、generic-password writeの`-w`はargv値を要求し、承認済みのCLI＋stdin方式ではsave／updateを成立できないことが判明した。前記の実装方式承認はwrite経路について保留し、D1を`BLOCKED`へ戻す。方式変更、Native Keychain API／bridge、または新規Packageの採用は別途承認されるまで行わない。

2026-09-01、HumanがNative Keychain API／bridge方式を承認した。D1はmacOS Keychain Services APIをNative bridgeから呼び出し、Credentialをargv、File、Environment、Logへ出さずにsave／get／atomic update／deleteを実装する。第三者Packageの追加と実macOS Evidenceは別Gateのままとする。

2026-09-01、AWOP-05-03-D1-R2の実差分、受入条件、局所ValidationをCoordinatorが確認し、D1のsave／get／update／delete、atomic update、fail-closed、Credential非開示、Runner Buildを受入済みと判定した。実macOS Keychain操作と署名・notarizationはD3へ残す。

## 実装停止Gate

標準機能または既存依存でKeychain境界を実現できない場合は、Native bridge／Packageを推測で追加せずCoordinatorへ返す。

2026-09-02、D1-R6で、上記のLogin Keychain resolver／CLIを現行の保存経路として使わず、Data Protection Keychainへ切り替える追補を受入した。Migration、Dual-read／write、Login Keychain fallbackは追加しない。D0のservice／account、同一macOSユーザー、User scope、iCloud同期なし、Exportなし、Credential非開示、stable result mappingは維持し、署名済みTarget・Entitlement・Provisioningと実macOS CRUD／CleanupはD3およびAWOP-05-10のGateで確認する。
