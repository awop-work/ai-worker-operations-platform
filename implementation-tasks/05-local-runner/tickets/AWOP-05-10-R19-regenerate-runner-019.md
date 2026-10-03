# AWOP-05-10-R19: ローカルHTTPS対応Runner 0.1.9を生成する

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：requirements/05-local-runner.md 8.1、利用者の新配布物生成とローカル登録修正依頼
- 依存：AWOP-05-10-R18（DONE）、AWOP-05-10-R15（DONE）
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main
- Base：main `76a2b60`とR13・R15・R18受入済み差分

## 目的とWorker担当

受入済みSourceから0.1.9をBuildし、既存release toolingだけでunsigned DMGとchecksumを作成・検証する。Source、Version、依存、既存他者差分を変更しない。Macで信頼済みCAを使うNative起動変更と、既存の非表示File／導入文言を新配布物へ含める。固定Node 24.14.0の受入済み入力はSpec側 `implementation-tasks/acceptance-artifacts/AWOP-05-10-R15/inputs/node` に保持されている。利用者の秘密鍵・証明書、Keychain資格情報は入力に含めない。

Workerの出力はOSの一時Directory配下の `awop-r19-artifacts` に作成する。既存Directoryがある場合は削除・上書きせず報告する。Coordinatorが回収後、Spec側 `implementation-tasks/acceptance-artifacts/AWOP-05-10-R19/unsigned` へ実体とchecksumを移し、署名・配布のConsumer受入完了まで保持する。WorkerはSpec側へ書き込まない。

## Write Scope

- `packaging/release.ts`（既存Scriptの実行対象だけ。Source編集は禁止）

Buildとunsigned生成物はGit管理外のdist／指定一時Directoryだけに作る。変更PathはSource変更なしとして報告する。

## Coordinator担当と承認Gate

0.1.9のunsigned実体を永続保持して検証した後、Appleへ送る新App／Node／ライブラリ、公証・署名timestampとローカル配布切替の範囲を明示して新Versionの承認を得る。承認までApple接続・署名timestamp・公証・配布切替を行わない。承認後は既存KeychainとProvisioning入力、受入済み手順を再利用し、署名・公証・DMG検証と実ダウンロードchecksumを確認する。公開用の旧0.1.8 DMGとchecksumだけを新配布検証後に整理し、旧受入Artifactは保持する。Staging／本番公開、実RunnerのInstall／登録、Commit／Push／PRは含まない。

## 受け入れ条件

- [x] 固定Node 24.14.0と0.1.9のNative／TypeScript Buildでunsigned DMGとchecksumを生成・検証する
- [x] Manifestはunsigned／notarization未成立を正しく示し、新Native起動と既存の導入改善を含む
- [x] Artifact実体・checksumを指定した永続引渡し先へ保持する
- [x] 明示承認後に署名・公証・実DMG検証が成功する
- [x] ローカルWeb配布実体とControl Plane metadataが新版／同checksumを指し、実取得に成功する

## 検証

`npm run build`、`npm run release:bundle`、`npm run release:verify` と既存DMG検証を使う。Source変更なしのためR18の成功済みTestを同じSnapshotで反復しない。Manifest Version、Nativeのsystem CA引数を含むBuild入力と生成物、DMG可視App／Applicationsとhidden bin／JSON、checksum、diff checkを確認する。unsignedを正式配布完了と報告しない。秘密値、Raw Log、ローカル絶対PathはReportへ含めない。

## 開始Gate

R18の実差分・AC・局所検証・実CA信頼を確認してDONE。Runnerの同じGroup Branchと既存差分を維持し、R17のSpec Scopeと重複しない。受入済み固定Nodeの実体をCoordinatorが再確認し、現在のchecksumを追記してからDispatchする。

Node input SHA-256: `106cb651995a895b537edc57abbbd2645a095c969dd2cd746e348f7c75b2b88a`.

## Coordinator継続確認

attempt-01はpartial。Source変更なし、TypeScript／Native BuildとDistribution検証成功を確認して回収した。DMG生成のhdiutil失敗とNative成果物確認が残るためIN_PROGRESSを継続する。生成AppのNative host checksumは現在のBuild出力と一致した。Coordinatorが同じ受入済みSource／Node入力からsandbox外のDMG生成を試し、指定永続引渡し先へ保持して検証を続ける。通常DB、Keychain、Apple送信は行っていない。

## attempt-02: Native成果物の局所確認

Coordinatorが既存Buildと固定Node入力を使って指定永続引渡し先のunsignedにDMGを生成中で、実体は既に作成されている。hdiutilの再実行とDMG受入はCoordinatorが担当する。Workerは既存一時Directoryを削除・再生成しない。

残るWorker確認は、生成App内の最適化済みNative hostがsystem CA引数を実際にNodeへ渡すことである。stringsの一致だけで判定せず、R18の使い捨てApp Layout／fake Node方式を現在の生成Native executableに対して使い、`--use-system-ca` がscriptより前にあることとCLI引数保持を確認する。新たなNative compileとSource編集は不要。合成FixtureはTypeScriptから一時Directoryへ作り、既存Build／配布Appを変更しない。必要ならWorkerの一時生成Appと永続unsigned AppのNative checksum一致を確認する。現在のScope外のSource、鍵、Keychain、通常DBへ触れない。

Native確認とSource差分なし／diff checkを満たしたらWorker担当をcompletedとして返す。署名・公証・ローカル配布切替とApple承認は引き続きCoordinatorの未完了Gateとする。

## Coordinator永続Artifact確認

sandbox外で受入済み入力と同じBuildからunsigned DMGを生成し、既存release toolによるDMG検証が成功。指定永続引渡し先のunsignedにApp／DMG／checksum実体を保持した。DMGは43,375,355 bytes、SHA-256 `92f40c828e7c8c2ad401678e6480272ad4d2a3b59406b3dd87964a954923fec4`、sidecar一致。外側Manifestはversion 0.1.9、固定Node 24.14.0、signed=false／notarized=false。Apple送信・署名timestamp・公証・配布切替は未実施。

## attempt-02回収と残るGate

生成済みNative hostに対するfake Nodeの実引数確認、Build出力とのchecksum一致、Source変更なし、diff check成功を確認してReportを回収した。Coordinatorのunsigned DMG検証と永続保持を合わせ、最初の3条件を確認済みとした。署名・公証・ローカル配布切替は未実施のため、TicketはIN_PROGRESSを維持する。

## Coordinator最終受入

Apple送信・署名公証・ローカル切替とGitHubログイン検証の具体的な確認に対し、利用者から「おわらせてください」と継続指示を受けた。固定unsigned checksumを再照合し、復元済みKeychain設定とProvisioning入力で既存署名・公証pipelineを実行した。pipeline exit 0でdeep／strict署名、Gatekeeper、公証staple、DMG検証が成功した。署名済み0.1.9 DMGは43,357,729 bytes、SHA-256 `9d9572a9ae1b5774522bc46b240c0e4a0ea6656f346d44b9d5925674b3b2cc15`。指定永続引渡し先のsignedに実体とchecksumを保持した。

ローカルWebの配布実体とControl Plane opt metadataを0.1.9／同checksumへ切替え、Control Plane開発プロセスだけを再起動した。通常Control PlaneのCWD・Next環境読込と実metadata readerでavailable／0.1.9／checksum一致を確認。固定Nodeのsystem CAを使い、証明書検証を有効にしたHTTPS GET 200、43,357,729 bytes、取得bytesのSHA-256一致を確認した。HTTPS Health 200も成功。導入画面のDownload情報はClient側で認証後に取得するため、未認証HTMLにリンクがないことを配布失敗とは扱わない。認証後の画面と登録コード発行はR17で追跡する。

旧公開用0.1.8 DMGとsidecarの2Fileだけを、旧受入原本とchecksum一致を確認して削除した。公開Directoryには0.1.9 DMGとsidecarだけがある。削除File名と旧metadataはR19の永続引渡し先に保持し、R15の署名済み原本も保持した。実RunnerのInstall／登録、Staging／本番配置、Commit／Push／PRは行っていない。
