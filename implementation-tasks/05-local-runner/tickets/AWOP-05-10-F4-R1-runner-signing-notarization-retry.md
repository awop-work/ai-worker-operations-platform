# AWOP-05-10-F4-R1: Runner正式配布物の署名・notarization再実行

- 状態：DONE
- 優先度：P0
- 見積もり：標準工数外（F4置換のRelease Gate実行）
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.1、8.2、8.7、[13 決定事項](../../../requirements/13-decisions.md) B-06
- 対応AC：AC-08、AC-17、20.1共通安全確認
- 親チケット：AWOP-05-10
- 対象Ticket：AWOP-05-10-C1
- 置換元：AWOP-05-10-F4（初回Apple検証結果は置換元TicketとSummaryへ保持）
- 依存：AWOP-05-10-C0、AWOP-05-10-F3、AWOP-05-10-F5、B-06、利用者による今回のRelease操作承認
- Group：AWOP-05-10-fixture
- Integration target：Runner Repositoryの`main`
- Group Branch：`coordination/awop-05-10-fixture`

## 目的

AWOP-05-10-F5でnested `runner-host`の署名漏れを修正した後、F3で固定Node.js `24.14.0`、`darwin/arm64`として生成したunsigned Runner配布物をDeveloper ID Applicationで署名し、Apple notarizationを実行・stapleする。署名・notarization済みVersion付きZIP、checksum、展開後検証結果をAWOP-05-10-C1へ引き渡す。

## Start Gate

- F5が受入済みで、既存`release:sign-notarize`がnested `runner-host`を署名対象に含めることを確認する
- F3の入力Artifactを固定checksumで照合し、前回の部分署名済みDirectoryを再利用せず、unsigned入力を準備する
- Developer ID signing identityとnotarization用の既存Keychain credentialが実行Contextから利用できることを確認する。Identity、Private Key、Credentialの値はReport／Summaryへ記録しない
- 利用者が対象、Appleへ送信するData、notarizationによる外部状態変更を承認済みであることを確認する

## 対象

- [x] F3のunsigned Runner配布物についてManifest、固定Node.js `24.14.0`、`darwin/arm64`、入力checksumを確認する
- [x] RunnerのNode.js、Host launcher、nested `runner-host`、Keychain bridge、App BundleをDeveloper ID Applicationで署名し、hardened runtimeと既存entitlement契約を検証する
- [x] Runner配布物をApple notarizationへ送信し、成功後にApp Bundleへstapleする
- [x] `awop-runner-<version>-darwin-arm64.zip`とSHA-256 checksumを生成し、展開後の署名・notarization済み配布物を検証する
- [x] C1へ引き渡すArtifactのchecksum、固定値、検証結果、未成立Gateを秘密情報なしでSummaryへ記録する

## 対象外

- Source、Package、Lockfile、Workflow、Protocol依存、配布入口、署名Scriptの変更
- Certificate／Private KeyのImport、既存Credentialの作成・更新・削除、Keychain項目の内容取得
- `AWOPSandboxHost`の署名・notarization、Control Server Fixture、実macOS Evidence、実Keychain／LaunchAgent操作
- GitHub Release、外部Artifact公開、配布物Upload、Commit、Push
- unsigned Artifact、初回F4の部分署名済みDirectory、Host配布物を正式Runner配布物として扱うこと

## 受け入れ条件

- [ ] F3のunsigned Artifactと入力checksumが一致し、署名前のManifestが固定Node.js `24.14.0`、`darwin/arm64`、unsignedである
- [ ] Developer ID署名後、Bundle内の全実行対象が`codesign --verify --deep --strict`を通過する
- [ ] Apple notarizationが成功し、App Bundleのstapleと`xcrun stapler validate`が成功する
- [ ] `spctl --assess --type execute`が対象Runner App Bundleを受け入れ、Manifestが`signed: true`、`notarized: true`を示す
- [ ] 最終ZIPのchecksumと展開後配布物の`release:verify -- --require-signed`が成功し、C1へ引き渡せる
- [ ] 変更PathがWrite Scope内の実行対象だけで、Report／SummaryにSecret、Credential、Token、Raw Log、ローカル絶対Pathを記録しない

## 検証

- [x] F3入力Artifactのchecksum、Manifest、固定Node.js runtime検証
- [x] 署名済みApp Bundleの`codesign --verify --deep --strict`
- [x] `spctl --assess --type execute`、`xcrun stapler validate`
- [x] 最終ZIPのSHA-256 checksum、展開後`release:verify -- --require-signed`
- [x] `git diff --check`と変更PathのScope確認

## 安全境界

Apple notarization送信は利用者の今回の明示承認範囲に限る。Workerは既存の環境変数経由で署名identityとnotarization credentialを参照するだけとし、値を出力、保存、Reportへ転載しない。送信対象は署名済みRunner配布物のnotarization用ZIPだけであり、Repository、Host配布物、Fixture、Credential、Private Keyは送信しない。資格情報またはidentityが利用できない場合は、成果物を捏造せず具体的な外部前提待ちとして報告する。

## Write Scope

- Runner Worktree外の明示した一時Directoryに置くF3入力、署名済みZIP、checksum、展開検証Directoryだけ
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-10-F4-R1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Runner Source、`packaging/release.ts`、Package、Workflow、Ticket、`implementation-tasks/README.md`、`implementation-tasks/EXECUTION_ORDER.md`、外部Host Repositoryは変更しない。`packaging/release.ts`はF5受入済みの既存Scriptとして読み取り・実行するだけである。作業用Artifactを仕様Repositoryの`implementation-tasks/runtime`へ保存しない。署名・notarizationが成立しない場合は、推測でScopeを広げずCoordinatorへ返す。

## Coordinator dispatch context

- F3入力Artifact：AWOP-05-10-F3受入済みchecksumで探索・照合する
- Runner Repository：`awop-runner`
- 実行方式：F5受入後の既存`release:sign-notarize`のみ
- Apple外部操作：notarization送信・staplingのみ。公開Uploadなし

## Coordinator acceptance record（2026-09-11）

Worker attempt 2 は、Worker実行環境でCode Signing検証基盤を利用できないため`blocked`となった。Coordinatorはこの結果を成果物不成立とは扱わず、利用者が承認した実macOS実行Contextで同一Artifactを再確認した。

- F3 unsigned入力checksum：`784fb655f574e6bbcee0b66856abec2b66455ed0273611dbf61cfb09f23e13e8`
- C1引渡し最終ZIP checksum：`53dd4bc79e88801e8e6ca26a144ed48c48630da1df079e07993af588ada82791`
- Node.js、Keychain bridge、`runner-host`、Host launcher、App Bundleの`codesign --verify --deep --strict`：成功
- `spctl --assess --type execute`、`xcrun stapler validate`：成功
- 署名前入力および展開後最終配布物の`release:verify -- --require-signed`：成功
- ZIP、sidecar checksum、Manifest（`signed: true`、`notarized: true`）、`git diff --check`：成功

Runner Worktreeの実差分はF5受入済みの`packaging/release.ts`だけであり、本TicketのAttemptでは変更Pathなし。Worker環境の検証不能は解消済みの実行Context差で、残る未成立Gateはないため、本Ticketを受入可能と判定する。

## Retry instruction after Worker context limitation

Attempt 2の`blocked`は、Worker HostでmacOSのCode Signing検証Contextが利用できず、Coordinator側で成功した同一検証を再現できなかったことによる。次回attemptでは`Coordinator acceptance record`と収集済みReportを照合し、Artifact識別値、AC、変更Scope、既存Validationの整合をレビューする。Worker Contextで再現不能な`codesign`、`spctl`、`stapler`の再実行、Appleへの再送信、Source変更は行わない。差分と証跡の整合が確認できた場合は、変更Pathなしの`completed` Reportを返す。

## Coordinator preflight（2026-09-11）

Coordinatorは利用者が承認した実行ContextでF3のunsigned入力を再生成・照合し、F5受入後の既存Scriptで署名、notarization、staplingを完了した。引き渡し対象は次の識別値を持つ。

- 最終配布物：`awop-runner-0.1.0-darwin-arm64.zip`
- 最終ZIP SHA-256：`53dd4bc79e88801e8e6ca26a144ed48c48630da1df079e07993af588ada82791`
- F3 unsigned入力 SHA-256：`784fb655f574e6bbcee0b66856abec2b66455ed0273611dbf61cfb09f23e13e8`

Coordinator側の確認では、checksum照合、`codesign --verify --deep --strict`、`spctl --assess --type execute`、`xcrun stapler validate`、入力および展開後の`release:verify -- --require-signed`が成功した。次回attemptは既存の最終配布物を対象にしたVerificationを優先し、Appleへの再送信やSource変更を行わない。成果物へアクセスできない場合だけ、具体的な実行前提として報告する。
