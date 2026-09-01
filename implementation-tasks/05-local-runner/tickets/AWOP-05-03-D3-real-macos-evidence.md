# AWOP-05-03-D3: 実macOS Keychain Evidence

- 状態：BLOCKED
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/05-local-runner.md` 8.1、8.6、`requirements/10-deployment-and-quality.md` 18.1、`requirements/13-decisions.md` B-06
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-05-03
- 依存：AWOP-05-03-D0〜D2、B-06、承認済み実macOS環境

## 目的

D0〜D2をB-06 Revision 1で定めたApple Silicon／macOS 26.x、固定VersionのNode.js 24 runtime、必要権限の承認済み実macOS環境で検証し、実Keychain CRUD、否定系、Credential非開示、CleanupをRelease Evidenceとして残す。配布物の署名・notarization実行は本Ticketの実機Evidenceと別の明示承認Gateで扱う。

## Write Scope

- `tests/integration/awop-05-03-keychain.test.ts`
- `tests/unit/awop-05-03-credential-redaction.test.ts`
- `implementation-tasks/summaries/AWOP-05-03`

`package.json`、tsconfig、Compiled Test discovery、AWOP-12-03 Registryは共有ScopeとしてCoordinatorが別途一度だけ予約する。

## 対象

- [ ] 実Keychainのsave／get／atomic update／deleteとlocked／missing／途中Process停止を検証する
- [ ] 旧／失効Credential、Runner削除、Project権限喪失、Generation不一致を副作用なしで拒否する
- [ ] 再認証後のRunner ID維持、Log／Error／診断／EvidenceのCredential非含有、Test itemのCleanupを確認する
- [ ] B-06で承認された対応環境以外を成功Evidenceとして扱わず、未承認環境・未成立境界は`NOT_RUN`／`RELEASE_BLOCKER`へ倒す

## 対象外

Code Signing／notarization／install、LaunchAgent、Heartbeat／Lease、Git／AI CLI CredentialのAWOP-05-10 Evidence、Backup復元、横断E2E、UI。

## 受け入れ条件

- [ ] Test専用itemだけを使い、利用者の既定Keychainや実Credentialへアクセスしない
- [ ] Credential、Token、Pairing Code、Keychain query、絶対Path、Raw LogをEvidenceへ保存しない
- [ ] Cleanup失敗、未承認環境、未実行をPASSに変換しない

## 検証

- [ ] 承認済み実macOS Integration Test、障害注入、redaction Unit、Evidence Secret scan／構造検査、Cleanup

## 実行停止Gate

B-06の承認済み環境、署名Host、対応macOS／Node.js／権限、無害Fixture、Cleanup手順、Safe Evidence形式のいずれかが未承認ならKeychainを開かず、`NOT_RUN`／`RELEASE_BLOCKER`で停止する。
