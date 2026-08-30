# AWOP-05-03-D0: Keychain itemとCredential契約

- 状態：TODO
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/05-local-runner.md` 8.1、8.6、`requirements/13-decisions.md` B-06
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-05-03
- 依存：AWOP-05-02-C2、AWOP-05-01-P5、B-06 Revision 1、Keychain Policy設計Gate

## 目的

Runner Device CredentialをOpaque値として扱い、B-06 Revision 1のKeychain／Credential境界と整合するKeychain item identity、access policy、Runner ID／Owner／Canonical Control Server Binding、安全な結果面を固定する。Code SigningのPrivate Keyはこの契約の保存対象にしない。

## Write Scope

- `src/local-runner/credential-contract.ts`
- `tests/unit/awop-05-03-credential-contract.test.ts`

## 対象

- [ ] service名、account名、access policyとCredential形式を、B-06の運用担当によるKeychain管理境界と整合する承認済み契約として定義する
- [ ] Runner ID、Owner、Canonical Control Serverの混同と未知Policyをfail-closedで拒否する
- [ ] Credential値、Keychain query、OS Error詳細、絶対PathをLog／Error／診断へ出さない結果契約を作る

## 対象外

Keychain API、CRUD、TTL／rotation／revoke、Transport／Session、Schema／Migration、新規Package、UI。

## 受け入れ条件

- [ ] Client指定のOwner／Runner IDを認証根拠にしない
- [ ] Credentialを設定File、DB、通常Log、Error、Auditへコピーしない
- [ ] 共有redactionを再利用し、汎用Secret基盤を追加しない。Code Signing Private KeyをRepository、Control Server、配布物、Log、Audit、Summaryへ保存しない

## 検証

- [ ] Unit Test：形式、Binding混同、未知Policy、値／Path／OS詳細の非開示

## 実装停止Gate

service／account naming、access policy、Credential形式、expiry／renewal／revocationの決定、B-06のKeychain管理境界、AWOP-05-02-C2統合を確認できなければ実装しない。
