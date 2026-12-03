# AWOP-05-03-D0: Keychain itemとCredential契約

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/05-local-runner.md` 8.1、8.6、`requirements/13-decisions.md` B-06
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-05-03
- 依存：AWOP-05-02-C2、AWOP-05-01-P5、B-06 Revision 1、Keychain Policy設計Gate

## 目的

Runner Device CredentialをOpaque値として扱い、B-06 Revision 1のKeychain／Credential境界と整合するKeychain item identity、access policy、Runner ID／Owner／Canonical Control Server Binding、安全な結果面を固定する。Code SigningのPrivate Keyはこの契約の保存対象にしない。

## 確定済み設計判断

- 2026-08-31T09:53:54Z：Keychain Itemの分離単位は`Runner ID × Canonical Control Server Origin`とする。Project／Repositoryごとには分けず、同じRunnerと同じControl Server Originでは1つのDevice Credentialを使う。
- 2026-08-31T09:55:38Z：Keychain Itemの`service`属性は`awop.runner.device-credential.v1`とする。これはKeychain内のCredential識別子であり、RunnerのLaunchAgent名、プロセス名、UI表示名、配布物名ではない。
- 2026-08-31T09:56:32Z：Keychain Itemの`account`属性は`runner:<Runner ID>:origin:<Canonical Control Server Origin>`とする。
- 2026-08-31T09:57:26Z：Access Policyは、ログイン中の同一macOSユーザーのLogin Keychainと同ユーザーのUser LaunchAgent／Runnerに限定する。他ユーザー、System-wide daemon、root、iCloud同期、Keychain外へのExportは許可しない。Keychainロック、権限拒否、Item不在時はCredentialを使用せず、`PAUSED`／利用不可へ倒す。
- 2026-08-31T09:58:19Z：CredentialはServerがPairing完了時に生成する暗号学的乱数32 bytesをpaddingなしBase64URL（43文字）で表すOpaque Bearer値とする。Runner ID、Owner、Origin、権限などの情報は値へ埋め込まない。Keychain以外へ保存・出力しない。
- 2026-08-31T10:04:35Z：Device Credentialの絶対有効期限は発行またはrotationから30日とし、期限7日前から現在のCredentialによる自動renewalを許可する。Serverはrenewal時にRunner ID、Owner、Canonical Control Server Origin、最新権限を再確認し、新CredentialのKeychain保存成功後に旧Credentialを無効化する。renewal失敗による期限切れ、明示的な失効、Keychain Item消失、Owner／権限変更時だけ再ログインと再Pairingを要求する。
- 2026-08-31T10:05:36Z：Credential期限切れを検知した場合、新規Taskの受領を停止し、実行中のAI CLI／Repository由来Commandを通常の安全停止手順で停止する。未送信または期限切れ後に届いたResultはstaleとして受け付けず、再認証とCheckpoint／Worktree確認が完了するまでRunnerを`PAUSED`に保つ。
- 2026-08-31T10:11:11Z：Error／診断は安定した理由Codeだけを外部へ返す。`CREDENTIAL_EXPIRED`は期限切れ、`CREDENTIAL_REVOKED`はServer側の失効、`CREDENTIAL_NOT_FOUND`はKeychain ItemまたはCredential不在、`CREDENTIAL_ACCESS_DENIED`はKeychainロックまたはOS権限拒否、`CREDENTIAL_POLICY_REJECTED`はRunner ID／Owner／Origin／Policy不一致、`CREDENTIAL_UNAVAILABLE`はその他のKeychain／OS内部障害を表す。Credential値、Keychain query、OS Error詳細、絶対PathはLog／Error／Audit／診断へ出さない。

## Write Scope

- `src/local-runner/credential-contract.ts`
- `tests/unit/awop-05-03-credential-contract.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-03-D0/`（新規Summaryのみ）

## 対象

- [x] service名、account名、access policyとCredential形式を、B-06の運用担当によるKeychain管理境界と整合する承認済み契約として定義する
- [x] Runner ID、Owner、Canonical Control Serverの混同と未知Policyをfail-closedで拒否する
- [x] Credential値、Keychain query、OS Error詳細、絶対PathをLog／Error／診断へ出さない結果契約を作る

## 対象外

Keychain API、CRUD、TTL／rotation／revoke、Transport／Session、Schema／Migration、新規Package、UI。

## 受け入れ条件

- [x] Client指定のOwner／Runner IDを認証根拠にしない
- [x] Credentialを設定File、DB、通常Log、Error、Auditへコピーしない
- [x] 共有redactionを再利用し、汎用Secret基盤を追加しない。Code Signing Private KeyをRepository、Control Server、配布物、Log、Audit、Summaryへ保存しない

## 検証

- [x] Unit Test：形式、Binding混同、未知Policy、値／Path／OS詳細の非開示

## 実装停止Gate

service／account naming、access policy、Credential形式、expiry／renewal／revocationの決定、B-06のKeychain管理境界、AWOP-05-02-C2統合を確認できなければ実装しない。

## 設計追補

2026-09-02、開発中のため既存Login Keychain itemのMigration、Dual-read／write、後方互換は不要とする明示承認を受けた。Login Keychain固定の具体実装はAWOP-05-03-D1-R6でData Protection Keychainへ置き換える。D0で確定したservice／account、同一macOSユーザー、User scope、iCloud同期なし、Exportなし、他ユーザー・System-wide daemon・root禁止、Credential非開示の不変条件は維持する。

D1-R6ではData Protection Keychain adapterとcaller override拒否を受入済みとした。署名済みTarget、Entitlement、Provisioning境界と実macOS CRUD／Cleanup Evidenceは、引き続きD3およびAWOP-05-10のGateで確認する。
