# AWOP-05-03-D1-R1: Login Keychain境界のCLI反映

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（PRレビュー追補）
- 種別：受入レビュー追補
- 対応要件：`requirements/05-local-runner.md` 8.1、8.6
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-05-03
- 対象Ticket：AWOP-05-03-D1
- 依存：AWOP-05-03-D1

## 目的

D0で固定した`keychain: "login"` policyを、D1の`/usr/bin/security` CLI全操作へ反映し、default Keychain任せでCredential保存先が変わる経路をなくす。

## Write Scope

- `src/local-runner/keychain-credential-store.ts`
- `tests/unit/awop-05-03-keychain-store.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-03-D1-R1/`（新規Summaryのみ）

## 対象

- [x] D0のLogin Keychain policyを保存、取得、更新、削除のCLI boundaryへ明示的に反映する
- [x] Login Keychainを解決できない、または承認policyと異なる場合にdefault Keychainへfallbackせず停止する
- [x] Fake runnerで全操作のKeychain指定とpolicy境界を検証する

## 対象外

- Credential lifecycle、expiry、renewal、revocation、再認証
- 実macOS Keychain操作と実機Evidence（D3対象）
- Native bridge、Package、Server、Schema、Migration、UI
- PR Merge、Force Push、Remote Branch操作

## 受け入れ条件

- [x] D1の4操作が承認済みLogin Keychainを明示指定し、default Keychainを使用しない
- [x] Login Keychain解決失敗とpolicy不一致をfail-closedに扱う
- [x] CLI引数、stdin、Error、Log、SummaryへCredential値やOS詳細を出さない
- [x] 既存のD1 Unit Test（11件）と追加するpolicy boundary Testが成功する

## 検証

- [x] `npx tsc -p tsconfig.runner.json --noEmit --pretty false`
- [x] `npx tsc -p tsconfig.spikes.json --noEmit --pretty false`
- [x] `JITI_TSCONFIG_PATHS=true node node_modules/jiti/lib/jiti-cli.mjs tests/unit/awop-05-03-keychain-store.test.ts`
- [x] 変更PathのLint、`git diff --check`

## Coordinator Review

PR #57のレビューで、D0の`KEYCHAIN_ACCESS_POLICY.keychain`がD1のCLI引数へ反映されず、ユーザー環境のdefault Keychainへ保存され得ることが指摘された。8.1のmacOS Keychain保存先境界とD0契約に直接反するため修正必須と判定した。レビュー指摘のとおり、stdinによるCredential入力方針は維持し、保存先指定だけを補正する。
