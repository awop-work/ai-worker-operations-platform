# AWOP-05-10-R15: 導入改善を含むRunner 0.1.8を生成し旧配布物を整理する

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：requirements/05-local-runner.md 8.1、利用者の新配布物生成・古いもの削除依頼
- 依存：AWOP-05-10-R13（DONE）、AWOP-05-10-R14（DONE）
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main
- Base：main `76a2b60`とR13受入済み差分

## 目的

導入改善済みRunnerの新Versionを生成し、検証後にローカル配布先を新Versionへ切り替えて旧配布Fileを整理する。

## Worker実装

package.jsonとpackage-lock.jsonのRunner Versionだけを0.1.7から0.1.8へ更新する。既存Dependency pin・lock内容・R13差分を保持する。npm run buildでTypeScriptとNative executableを生成し、Version一致とdist/packaging/release.js内のhidden flag処理、Native案内のBuild入力を確認する。新Dependency取得・署名・外部接続・配布先変更はしない。

## Write Scope

- package.json
- package-lock.json

## Coordinator引渡し

Coordinatorは既存Node.js 24.14.0のローカル入力、署名・Keychain profile・Provisioning Profileを復元し、外部送信の承認範囲を確認する。新Appを含む0.1.8 DMGを生成・署名・公証・実検証後、永続implementation-tasks/acceptance-artifacts/AWOP-05-10-R15へ保持する。0.1.8生成と安全条件を検証してからローカルWebの配布領域とControl Plane配布Metadataを切り替える。

削除対象は、ローカルWeb public/runnerにある旧VersionのRunner ZIP／DMGと対応checksum sidecarとする。新しい0.1.8配布物・旧受入Evidenceの永続Artifact・Node Runtime／署名入力・ユーザーのインストール済みApp／設定／Keychain Credential・他のFileは削除しない。Stagingや本番公開、GitHub送信、Commit／Pushは対象外。Appleへの新App送信はユーザーAGENTSに従い対象とデータを明示した承認が必要。

## 受け入れ条件

- [x] 2つのpackage定義のVersionが0.1.8で、依存は変化しない
- [x] 新しいTypeScriptとNative Buildが成功し、受入済みの導入改善を含む
- [x] Coordinatorが0.1.8のchecksum・署名・公証・DMGの非表示Fileと可視App／Applications導線を実検証する
- [x] ローカルWebの配布実体とControl Plane Metadataが同じ新Version／checksumを指す
- [x] 新Artifactの検証・永続保持後に、明示した旧配布Fileだけを削除し、新配布物が取得できる

## 検証分担

WorkerはVersion-onlyの実差分、npm run build、git diff --checkとBuild outputの一致を報告する。R13成功済みの対象Test・型検査を同じSnapshotで反復しない。generated distはGit対象にしない。Coordinatorが署名／公証／DMG生成・配信実体・cleanupを担当する。未署名物を利用者向け成功扱いにしない。

## Coordinator途中確認

Workerの2FileのVersion-only差分とNativeを含むBuild成功を確認しReportを回収。署名済み0.1.7 DMGの既知checksumを照合して、固定Node 24.14.0とProvisioning入力を復元した。0.1.8 unsigned DMGの生成・構造／checksum／Node JIT・起動点検証が成功。SHA-256 `c78c3e6ba9f3d8bcf1c54309d04711240861901de8857cc9b74c506d510ce52b`。実体は指定した永続引渡し先のunsignedに保持。Apple送信の明示許可と既存Keychain Profile名の確認を利用者へ依頼中。ローカルの旧配布File・Metadataは新版の署名／公証検証後まで保持し、TicketはIN_PROGRESSを継続する。

## Coordinator最終受入

利用者がApple送信を明示許可。既存の公証Profile名をmatching shell historyから秘密値を出さず復元し、指定されたProvisioning入力と既存KeychainのDeveloper IDで署名／Apple公証を実行した。0.1.8のdeep／strict署名、Gatekeeper、stapleとDMG／固定Node検証が成功。署名済みDMG SHA-256 `3749bf9b113077d358845da4e4d7a1051c31ad33ef711936cf623f22421aaf1b`。実DMGをread-only mountしてbin／Manifestがhidden、App／Applicationsがvisible、Version／署名／公証フラグと新Native案内の内包を確認した。

永続引渡し先のsignedにDMGとsidecarを保持し、ローカルWeb配布実体とControl Plane opt配布Metadataを0.1.8／同checksumへ切替。ローカルControl Plane devだけを再起動し、Control Plane・Web proxy health 200、実導入ページの0.1.8 Download Link、HTTP GET 200と取得bytesのchecksum一致を確認した。旧Versionの公開用配布File 10件だけを削除し、配布Directoryには新版DMGとsidecarの2件を残した。削除File名は同引渡し先のremoved-download-files.txtに保持。旧受入Artifact・ユーザーの既存App／設定／Credentialは保持。Staging／本番配置と実Runnerの更新／登録／接続は今回行っていない。
