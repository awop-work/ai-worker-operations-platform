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
- `tests/unit/awop-05-03-keychain-store.test.ts`
- `implementation-tasks/summaries/AWOP-05-03/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

## 対象

- [ ] save／get／update／deleteとlocked／missing／access deniedの安全な結果を実装する
- [ ] 更新中の部分値や中間状態を観測させず、失敗時は旧値または未成立の安全な状態だけを残す
- [ ] Keychainが利用できないときは接続を開始せず、値を含まない解除手順を返す

## 対象外

expiry／renewal／revokeのPolicy、Runner ID再発行、Project認可、Transport／Session、実機Evidence、新規Native Package。

## 受け入れ条件

- [x] CredentialはKeychain以外に永続化しない
- [x] locked／missing／access deniedとCleanup失敗をfail-closedに扱う
- [x] Credential値、query、OS Error詳細をLog／Error／Summaryへ出さない

## 検証

- [x] Unit Test：fake／fault injectionによるsave／get／update／delete、二重更新、部分失敗、locked／missing、Cleanup失敗

## 実装停止Gate

標準機能または既存依存でKeychain境界を実現できない場合は、Native bridge／Packageを推測で追加せずCoordinatorへ返す。

## Coordinator Decision Gate

- Keychain実装方式は、macOS標準の`Security.framework`を直接呼び出す署名済みin-process N-API bridgeとして承認する。
- 使用APIは`SecItemAdd`、`SecItemCopyMatching`、`SecItemUpdate`、`SecItemDelete`に限定し、`security` CLI、第三者Package、plain pipe helperは使用しない。
- User scopeのData Protection Keychainで、after-first-unlock、device-only、non-synchronizable、no-prompt、exact identity検索を不変条件とする。D1のAdapter境界はbyte-onlyとし、実macOSの署名・entitlement・atomicity EvidenceはD3へ残す。
