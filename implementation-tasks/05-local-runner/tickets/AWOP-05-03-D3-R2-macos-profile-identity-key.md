# AWOP-05-03-D3-R2: macOS Profileのapplication identity key整合

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：`requirements/05-local-runner.md` 8.1、8.7、`requirements/13-decisions.md` B-06
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-05-03
- 対象Ticket：AWOP-05-03-D3-R1
- 依存：AWOP-05-03-D3-R1、B-06、承認済み実macOS環境のProfile形式

## 目的

実macOS provisioning profileが持つ標準の`Entitlements.com.apple.application-identifier`をD3 Host-side preflightが正しく読み取り、既存のProfile／Info.plist／Host・Child・Bridge署名identityの突合とfail-closed境界を維持したまま、承認済みBundleをD3へ渡せるようにする。

## Write Scope

- `scripts/agents/macos-d3-host-runner.ts`
- `tests/unit/agent-macos-d3-host-runner.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-03-D3-R2/`（新規Summaryのみ）

## 対象

- [x] 実macOS provisioning profileの`com.apple.application-identifier`をProfile parserのapplication identityとして扱う
- [x] Profile／Info.plist／署名Entitlementのprefix、bundle identifier、team identifier突合と、malformed／mismatch時のfail-closedを維持する
- [x] 実Profile形式を再現する安全なUnit fixture／回帰Testを追加または更新し、Credential、raw Profile、UDID、Access Groupを保存・出力しない

## 対象外

- Xcode project、Code Signing identity、Certificate／Private Key、Provisioning Profile、Developer Portal、notarizationの変更
- 実Keychain CRUD／Lifecycle Evidence、既存Credential、既定Keychain item
- D3本体のIntegration Test、Ticket状態、`implementation-tasks/EXECUTION_ORDER.md`のWorker更新

## 受け入れ条件

- [x] 実macOS Profileの標準keyでapplication identityをdecodeでき、正しい署名Bundleを`D3_PROVISIONING_PROFILE_INVALID`へ誤拒否しない
- [x] Profile／Info.plist／Host・Child・Bridge Entitlementの不一致、Malformed Profile、旧形式の未承認入力は従来どおりKeychain起動前に安全停止する
- [x] Profileのraw値、Certificate／Private Key、Credential、UDID、絶対Path、Raw LogをTest結果・Summary・Evidenceへ保存しない

## 検証

- [x] `agent-macos-d3-host-runner` Unit Test（実Profile key、mismatch、malformed、fail-closed回帰）
- [x] `npm run typecheck:repository-agents`
- [x] 変更PathのESLint、`git diff --check`

## 実装メモ

実macOS Profileで確認した標準keyを正本とし、Profile parserのkey名だけを最小修正する。既存のidentity形式検証、TeamIdentifier／ApplicationIdentifierPrefix、署名component突合、秘密情報非開示を弱めない。Profileの別名を無制限に受け付ける後方互換は追加しない。D3-R2受入後に、D3をREADY化して同じ承認済みBundleの実Keychain Evidenceを再Dispatchする。
