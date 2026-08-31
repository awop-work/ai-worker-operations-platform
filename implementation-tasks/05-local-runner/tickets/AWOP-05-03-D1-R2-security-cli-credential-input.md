# AWOP-05-03-D1-R2: Credential入力境界の実CLI整合

- 状態：READY
- 優先度：P0
- 見積もり：1人日（PRレビュー追補）
- 種別：受入レビュー追補
- 対応要件：`requirements/05-local-runner.md` 8.1、8.6
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-05-03
- 対象Ticket：AWOP-05-03-D1
- 依存：AWOP-05-03-D1-R1

## 目的

`security add-generic-password`／`-U`の実際の引数解釈と、D1で固定したCredential非開示境界を一致させる。現行実装のように`-w`の値なし指定とstdin入力を組み合わせ、実CLIがstdinのCredentialを保存すると仮定する経路を残さない。

Apple SecurityToolの公開実装では、generic password追加の`-w`は`getopt`の引数として受け取り、`passwordData = optarg`へ設定される。Human承認済みのNative Keychain API／bridge方式でこの制約を解消し、未承認の第三者Package、File、Environment、環境依存の代替経路は追加しない。

## Write Scope

- `src/local-runner/keychain-credential-store.ts`
- `src/local-runner/native/`（Native Keychain bridgeの実装・Runtime adapter）
- `tests/unit/awop-05-03-keychain-store.test.ts`
- Native bridgeのBuild／配布統合に必要な既存Build設定（必要な場合のみ）
- `implementation-tasks/summaries/AWOP-05-03-D1-R2/`（新規Summaryのみ）

## 対象

- [x] 実CLIがCredential本体を受け取る入力境界を、Credentialをargv、File、Environment、Logへ露出させずに成立させる。成立しない場合は安全な未実装として停止し、方式承認待ちを報告する
- [ ] save／updateが実際の`security`引数解釈でCredentialを保存できることを、実機操作または公式実装に基づく検証可能なContractへ反映する
- [x] Login Keychainの明示指定、fail-closed、Credential非開示を維持する

## 対象外

- Credential lifecycle、expiry、renewal、revocation、再認証
- 未承認のNative bridge、Swift／Objective-C helper、新規Package、外部Credential store
- 実macOS Keychainへの本番Credential操作。承認済み実機EvidenceはD3対象
- PR Merge、Force Push

## 受け入れ条件

- [x] `-w`の値なし指定へ依存せず、stdinの内容が実CLIで無視される／誤解釈される経路を除去する
- [x] Credentialをargv、File、Environment、Log、Error、Summaryへ出さない
- [ ] Native Keychain API／bridge方式で危険な仮実装を残さず、Coordinator承認済みのRuntime／Build境界へ統合する
- [ ] Login Keychain明示指定、既存D1のatomic update、fail-closedを壊さない

## 検証

- [x] `npx tsc -p tsconfig.runner.json --noEmit --pretty false`
- [x] `npx tsc -p tsconfig.spikes.json --noEmit --pretty false`
- [x] `JITI_TSCONFIG_PATHS=true node node_modules/jiti/lib/jiti-cli.mjs tests/unit/awop-05-03-keychain-store.test.ts`
- [x] 変更PathのLint、`git diff --check`
- [x] Apple SecurityToolの引数解釈または承認済み実macOS Evidenceに基づく入力境界確認

## Coordinator Review

PR #57の再レビューで、現行の`[..., "-w", "--", keychainPath]`は`-w`の必須引数として`--`を消費し、stdinのCredentialを実CLIへ渡さない可能性が指摘された。Apple SecurityTool公開実装の`getopt(..., "...w:...")`と`passwordData = optarg`を確認したため、修正必須と判定した。D1の「Credentialをargvへ載せない」と実CLIの制約が衝突する場合は、方式承認なしに実装を拡張しない。

2026-09-01：Report収集後、Worker差分を確認した。危険なwrite成功仮定は除去され、save／updateは`CREDENTIAL_UNAVAILABLE`へfail-closed、get／deleteのLogin Keychain境界は維持されている。HumanがNative Keychain API／bridge方式を承認したため、同じWrite Scopeでsave／updateとatomic update成功経路を再実装する。
