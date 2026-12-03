# AWOP-05-10-F4: Runner正式配布物の署名・notarization

- 状態：CANCELED
- 優先度：P0
- 見積もり：標準工数外（Release Gate実行）
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.1、8.2、8.7、[13 決定事項](../../../requirements/13-decisions.md) B-06
- 対応AC：AC-08、AC-17、20.1共通安全確認
- 親チケット：AWOP-05-10
- 対象Ticket：AWOP-05-10-C1
- 依存：AWOP-05-10-C0、AWOP-05-10-F3、AWOP-05-10-F5、B-06、利用者による今回のRelease操作承認
- Group：AWOP-05-10-fixture
- Integration target：Runner Repositoryの`main`
- Group Branch：`coordination/awop-05-10-fixture`

## 目的

AWOP-05-10-F3で生成・検証した固定Node.js `24.14.0`、`darwin/arm64`のunsigned Runner配布物を、既存のRunner配布組立契約に従ってDeveloper ID Applicationで署名し、Apple notarizationを実行・stapleする。署名・notarization済みVersion付きZIP、checksum、検証結果をAWOP-05-10-C1へ引き渡す。

Appleへ送信するのはF3で生成したRunner配布物だけとし、送信元RepositoryのSource、Credential値、Private Key、Host配布物、実機の秘密情報は送信しない。GitHub Release、外部Artifact公開、配布物Upload、RepositoryへのCommit／Pushは本Ticketの対象外とする。

## Start Gate

- F3のunsigned Artifact checksumを事前に照合する
- Runner Repositoryの既存`release:sign-notarize`および`release:verify -- --require-signed`の契約を変更せず利用する
- Developer ID signing identityとnotarization用の既存Keychain credentialがWorker実行環境から利用できることを確認する。Identity、Private Key、Credentialの値はReport／Summary／Ticketへ記録しない
- 利用者が対象、Appleへ送信するData、notarizationによる外部状態変更を承認済みであることを確認する

## 対象

- [ ] F3のunsigned Runner配布物についてManifest、固定Node.js `24.14.0`、`darwin/arm64`、事前checksumを再確認する
- [ ] RunnerのNode.js、Host launcher、Keychain bridge、App BundleをDeveloper ID Applicationで署名し、hardened runtimeと既存entitlement契約を検証する
- [ ] Runner配布物をApple notarizationへ送信し、成功後にApp Bundleへstapleする
- [ ] `awop-runner-<version>-darwin-arm64.zip`とSHA-256 checksumを生成し、展開後の署名・notarization済み配布物を検証する
- [ ] C1へ引き渡すArtifactのchecksum、固定値、検証結果、未成立Gateを秘密情報なしでSummaryへ記録する

## 対象外

- Source、Package、Lockfile、Workflow、Protocol依存、配布入口、署名Scriptの変更
- Certificate／Private KeyのImport、既存Credentialの作成・更新・削除、Keychain項目の内容取得
- `AWOPSandboxHost`の署名・notarization、Control Server Fixture、実macOS Evidence、実Keychain／LaunchAgent操作
- GitHub Release、外部Artifact公開、配布物Upload、Commit、Push
- unsigned ArtifactまたはHost配布物を正式Runner配布物として扱うこと

## 受け入れ条件

- [ ] F3のunsigned Artifactと入力checksumが一致し、署名前のManifestが固定Node.js `24.14.0`、`darwin/arm64`、unsignedである
- [ ] Developer ID署名後、Bundle内の実行対象が`codesign --verify --deep --strict`を通過する
- [ ] Apple notarizationが成功し、App Bundleのstapleと`xcrun stapler validate`が成功する
- [ ] `spctl --assess --type execute`が対象Runner App Bundleを受け入れ、Manifestが`signed: true`、`notarized: true`を示す
- [ ] 最終ZIPのchecksumと展開後配布物の`release:verify -- --require-signed`が成功し、C1へ引き渡せる
- [ ] 変更PathがWrite Scope内の実行対象だけで、Source変更がなく、Report／SummaryにSecret、Credential、Token、Raw Log、ローカル絶対Pathを記録しない

## 検証

- [ ] F3入力Artifactのchecksum、Manifest、固定Node.js runtime検証
- [ ] 署名済みApp Bundleの`codesign --verify --deep --strict`
- [ ] `spctl --assess --type execute`、`xcrun stapler validate`
- [ ] 最終ZIPのSHA-256 checksum、展開後`release:verify -- --require-signed`
- [ ] `git diff --check`と変更PathのScope確認

## 安全境界

Apple notarization送信は利用者の今回の明示承認範囲に限る。Workerは既存の環境変数経由で署名identityとnotarization credentialを参照するだけとし、値を出力、保存、Reportへ転載しない。送信対象は署名済みRunner配布物のnotarization用ZIPだけであり、Repository、Host配布物、Fixture、Credential、Private Keyは送信しない。資格情報またはidentityが利用できない場合は、成果物を捏造せず`partial`または具体的な外部前提待ちとして報告する。

## Write Scope

- Runner Worktree外の明示した一時Directoryに置くF3入力、署名済みZIP、checksum、展開検証Directoryだけ
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-10-F4/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Runner Source、`packaging/release.ts`、Package、Workflow、Ticket、`implementation-tasks/README.md`、`implementation-tasks/EXECUTION_ORDER.md`、外部Host Repositoryは変更しない。`packaging/release.ts`は既存の署名・notarization・verify Scriptとして読み取り・実行するだけである。作業用Artifactを仕様Repositoryの`implementation-tasks/runtime`へ保存しない。F3入力が見つからない、署名・notarizationが成立しない、または追加のSource変更が必要な場合は、推測でScopeを広げずCoordinatorへ返す。

## Attempt-01再評価（2026-09-11）

F3入力のchecksum、unsigned Manifest、unsigned／署名後の局所検証は成立した。利用可能なRelease実行Contextで署名済みBundleをAppleへ送信したところ、nested `runner-host`についてDeveloper ID署名、secure timestamp、hardened runtimeが不足していると判定された。既存`release:sign-notarize`の署名対象漏れであり、F4のWrite Scope外のSource修正が必要なため、AWOP-05-10-F5へ分離する。F5受入後にF3入力を再生成または再利用してF4を再実行する。F4の状態は`IN_PROGRESS`のままとする。

## Supersession（2026-09-11）

初回のRelease実行履歴とApple検証結果を保持する。nested `runner-host`の署名漏れ修正をF5へ分離し、F5受入後の再実行は[AWOP-05-10-F4-R1](./AWOP-05-10-F4-R1-runner-signing-notarization-retry.md)へ置換したため、本Ticketは未成立のまま`CANCELED`とする。正式Runner配布物の署名・notarization済みArtifactを生成したことは意味しない。

## Coordinator dispatch context

- F3入力Artifact：AWOP-05-10-F3受入済みchecksumで探索・照合する
- Runner Repository：`awop-runner`
- 実行方式：既存`release:sign-notarize`のみ
- Apple外部操作：notarization送信・staplingのみ。公開Uploadなし
