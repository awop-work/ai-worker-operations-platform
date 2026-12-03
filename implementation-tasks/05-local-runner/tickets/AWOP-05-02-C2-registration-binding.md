# AWOP-05-02-C2: Runner Bindingと契約統合Gate

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/05-local-runner.md` 8.1
- 対応AC：20.1共通安全確認
- 親チケット：AWOP-05-02
- 依存：AWOP-05-02-C0、AWOP-05-02-C1

## 目的

PairingのServer側結果とCLI要求を既存Runner正本へ接続し、Runner ID、Owner、Control ServerのBindingと副作用境界を統合Testで確認する。

## Write Scope

- `src/control-server/persistence/runner-registration.ts`
- `tests/unit/awop-05-02-runner-registration.test.ts`
- `tests/integration/awop-05-02-registration.test.ts`
- `tsconfig.repository-remaining.json`のAWOP-05-02専用Source／Test登録部分
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-02`

C0のPairing Store、C1のCLI入口、`prisma/schema.prisma`、Migration、Keychain、LaunchAgent、Repository Binding、Session／Command Sourceは変更しない。

## 対象

- [x] Server発行Runner ID、Owner、Canonical Control Server Originを既存Runner正本と照合する
- [x] Client指定ID／Owner／Projectで結果を差し替えられないことを確認する
- [x] 有効Codeの登録結果を一度だけ確定し、応答消失時のBlind Retryで二重登録しない
- [x] Safety Gate未確認の登録をProduction Runner有効化へ昇格させない

## 対象外

- Device CredentialのKeychain lifecycle、Project／Repository Binding、Session／Heartbeat、実HTTP／WSS、外部Service

## 受け入れ条件

- [x] 合成Issuer→C0→C1→C2で有効Codeの登録成功が一件だけ成立する
- [x] Replay、期限切れ、改竄、同時利用、別Origin、別Owner ContextでRunner／Binding副作用がない
- [x] Request／Response／Error／EvidenceにSecret、Credential、Path、Project内Dataがない

## 検証

- [x] Unit／Contract Integration Test
- [x] 専用DBが利用可能な環境で登録、失敗、Cleanupを確認する
- [x] Compiled Test discovery、Typecheck、Lint、`git diff --check`

## Coordinator受入Evidence

- Worker-1 attempt-1の実差分はC2 Write Scope内。Unit 8件、Build、全体Typecheck、対象Lint、file-size、`git diff --check`が成功。
- Coordinator側で専用DB `awop_test` をreset後、Compiled Integration 3件を実行し、3 PASS・0 Fail・0 Skipを確認。
- 有効CodeのRunner 1件登録、失敗時Runner／Binding副作用なし、同時Consumeの勝者1件とRunner 1件、Fixture Cleanupを確認。

## 実装メモ

登録成功とSafety Gateの分離はADR 0003、Pairing／Bindingの基準はADR 0007を参照する。C2だけが共有Compiled Test登録を担当する。
