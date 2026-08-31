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

## Write Scope

- `src/local-runner/credential-contract.ts`
- `tests/unit/awop-05-03-credential-contract.test.ts`
- `tsconfig.awop-05-03.json`
- `implementation-tasks/summaries/AWOP-05-03-D0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存Keychain、Credential、Pairing、Session、Transportの実装と`package.json`は変更しない。追加Scopeが必要な場合は実装を広げずCoordinatorへ返す。

## 承認済み設計値

2026-08-31にHuman Gate承認済み。D0は次の値を契約として固定する。

- Keychain item classはgeneric password、serviceは`awop.runner-device-credential.v1`
- accountは`rdc-v1-`に、Version 1のlength-delimited UTF-8 tuple（Canonical Control Server Origin、Runner ID、Owner User ID）をSHA-256でdigest化したlowercase hexadecimal文字列を続ける
- exactなservice＋accountを一意なitem identityとし、duplicate、複数match、別Origin／Runner／Ownerへのfallbackを拒否する
- User login Keychain、device-only、non-synchronizable、署名済みRunner Host限定、初回User unlock後のbackground accessをPolicyとする。具体的なmacOS attribute／ACL成立はD3で検証する
- Credentialは`rdc.v1.`＋32-byte CSPRNG bodyのunpadded Base64url表現とし、256-bitのOpaque bearerとして扱う。Client claimを埋め込まず、値を認証／認可Contextとして展開しない
- absolute TTLは30日、renewal開始は期限24時間前、renewal commit後は旧Credentialを即時拒否する。D0は定数と結果契約だけを所有し、時刻判定・更新・失効処理は実装しない
- `KEYCHAIN_LOCKED`、`KEYCHAIN_MISSING`、`KEYCHAIN_ACCESS_DENIED`、`CREDENTIAL_MALFORMED`、`KEYCHAIN_UNAVAILABLE`を安定Reason Codeとし、Credential、query、OS Error詳細、絶対Pathを結果へ含めない

## 対象

- [x] service名、account名、access policyとCredential形式を、B-06の運用担当によるKeychain管理境界と整合する承認済み契約として定義する
- [x] Runner ID、Owner、Canonical Control Serverの混同と未知Policyをfail-closedで拒否する
- [x] Credential値、Keychain query、OS Error詳細、絶対PathをLog／Error／診断へ出さない結果契約を作る

## 対象外

Keychain API、CRUD、TTL／rotation／revokeの実処理、Transport／Session、Schema／Migration、新規Package、UI。

## 受け入れ条件

- [x] Client指定のOwner／Runner IDを認証根拠にしない
- [x] Credentialを設定File、DB、通常Log、Error、Auditへコピーしない
- [x] 共有redactionを再利用し、汎用Secret基盤を追加しない。Code Signing Private KeyをRepository、Control Server、配布物、Log、Audit、Summaryへ保存しない

## 検証

- [x] Unit Test：形式、Binding混同、未知Policy、値／Path／OS詳細の非開示
- [x] `npx tsc -p tsconfig.awop-05-03.json --noEmit`
- [x] `npx tsc -p tsconfig.awop-05-03.json`後、対象compiled Unit Testだけを実行
- [x] 対象Source／TestのESLint
- [x] `git diff --check`

## 実装停止Gate

service／account naming、access policy、Credential形式、expiry／renewal／revocationの決定、B-06のKeychain管理境界、AWOP-05-02-C2統合は、AWOP-05-03-R1の受入と2026-08-31のHuman Gate承認により成立した。実macOSのattribute／ACL成立はD3 Gateへ残し、D0完了によってProduction Runnerを有効化しない。
