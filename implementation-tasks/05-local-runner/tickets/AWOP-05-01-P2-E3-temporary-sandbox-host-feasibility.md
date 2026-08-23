# AWOP-05-01-P2-E3: 一時App Sandbox Hostの実行可能性検証

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（受入Evidence支援。P2本体の工数とは別管理）
- 種別：一時環境の読み取り・実行可能性検証
- 親チケット：AWOP-05-01-P2
- 依存：AWOP-05-01-P2-E2、B-06承認（利用者承認済み。Production方式の最終決定は別途）

## 目的

このMacで利用可能なCommand Line Tools、Swift、ad-hoc Code Signingだけを使い、`/private/tmp`内に一時的な最小App Sandbox Hostを作成して、child processへsandbox制約を継承できるかを確認する。Production用のDeveloper ID、notarization、配布方式をこのTaskで決定せず、実Credentialを使わないSynthetic Evidenceの成立性だけを判定する。

## 受け入れ条件

- [x] Swift compiler、macOS SDK、`codesign`、App Sandbox entitlementの利用可能性と、信頼済みCode Signing identityの有無を確認する。証明書のImport、Keychain変更、Developer IDの作成は行わない
- [x] 可能な場合だけ、明示した一時Directory内に最小Host、entitlement、child launcher、Synthetic Fixtureを作成し、ad-hoc署名、署名内容、entitlement、child継承を確認する。作成物は検証後に明示PathだけCleanupする
- [x] Synthetic Keychain相当File、Git credential helper／store相当Fixture、Synthetic UNIX Endpointの4境界だけをchild processから検証し、実Credential、既定Keychain、既存SSH agent、利用者Git設定、外部Networkへ接続しない
- [x] 4境界すべての拒否、またはsandbox適用・署名・entitlement・child継承・Endpoint準備の不足を`PASS`／`PASS_WITH_BLOCKERS`／`RELEASE_BLOCKER`でSafe Evidenceへ記録する
- [x] ad-hoc署名のみの場合はTrusted Host／Gatekeeper／Production受領の証拠へ昇格させず、B-06／Security Review未完了として記録する
- [x] RepositoryのSource、Test、正式Ticket、ADR、README、`EXECUTION_ORDER.md`を変更せず、Summary以外のRepository差分を作らない

## 対象外

- Developer ID証明書、notarization、外部Developer Account、Keychain証明書Import
- 永続的なmacOSユーザー作成、権限変更、LaunchAgent、Network Extension、Docker／VMの導入
- 実Credential、外部Provider、外部Repository、外部DNS、外部Networkへの接続
- Production Runnerの署名・配布方式の確定

## 検証

- Command Line Tools／Swift／macOS SDK／`codesign`の利用可能性
- `security find-identity -v -p codesigning`の読み取り確認
- 一時Hostの署名、entitlement、child sandbox継承、Synthetic Fixtureの4境界
- Fixture、Host、Entitlement、Audit markerのCleanup確認
- `git diff --check`

## Worker制約

このTaskは環境検証専用とし、Repository変更は禁止する。一時作成物は`/private/tmp/awop-05-01-p2-e3-*`の明示したDirectoryだけに置き、検証終了時にそのDirectoryをCleanupする。既存User、Keychain、SSH socket、Git設定、外部Service、OS永続設定に触れず、sudo、権限昇格、Branch切替、Commit、Pushを行わない。ad-hoc署名をTrusted署名と表現せず、SummaryにはSecret、Credential、Token、Raw Log、絶対Path、完全なDiffを記録しない。

## Coordinator Review

Report、Summary、実際のRepository差分、Safe Evidence、署名・entitlement・child継承の結果を確認した。Swift／SDK、ad-hoc署名、静的entitlement検証は成立したが、有効な信頼済みIdentityは0件、ad-hoc App Sandbox Hostは起動abort、LaunchServices起動も失敗し、child継承と4境界の拒否は未証明だった。一時Host、Fixture、entitlement、Audit markerはCleanup済みで、Repository変更もなかったためE3を`DONE`として受入する。現Macで同じProbeを繰り返さず、P2の`BLOCKED`／`RELEASE_BLOCKER`、Production Runnerの`DISABLED`、B-06／Security Review未完了を維持する。
