# AWOP-05-10-R6-C3: 最新Runnerを配布しインストール・状態確認を接続する

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 親：AWOP-05-10-R6
- 所有Repository：awop-runner
- 依存：AWOP-05-10、AWOP-05-11-PR3（DONE、登録とinstalled serviceの既存契約）
- Group Branch：coordination/awop-runner-download-20261001
- Integration target：main（Runner）

## 目的・確認済み原因

利用者がダウンロードした0.1.0 ZIPのdist/main.jsは旧Snapshotで、runRunnerShellのregister/statusが未接続のstub、起動はproduction-wire-unavailableで終了する。署名済みであることだけを確認して旧ZIPを配信したため、現在のSource実装が反映されていなかった。0.1.0原本は消さず、同Versionの実体も上書きしない。最新mainから0.1.1を作り、未登録時の状態確認と署名済み配布物のclean installを利用者が実行できる入口へ接続する。

## Write Scope

- `package.json`
- `package-lock.json`
- `src/runtime/cli.ts`
- `src/runtime/main.ts`
- `src/installation/`
- `native/runner-host.swift`
- `packaging/release.ts`
- `README.md`
- `docs/dev/runner-distribution.md`
- `tests/unit/`
- `tests/integration/`

## 制約・範囲

最初に最新Sourceのstatusと配布Buildを確認し、足りない既存接続だけを修正する。既存installRunnerDistributionがsigned verifier・ユーザーLaunchAgent・既存データ保護を持つため、インストール入口がなければCLIのinstallからその処理へ最小接続する。未登録statusはunregisteredと明確に表示する。service起動前に登録が必要な場合は、エラーと実行手順を具体的に示す。新しいGUI、DMG、PKG、自動更新は追加しない。一般Taskの安全境界を解除しない。HTTP登録・証明書検証回避・Credential出力は追加しない。

WorkerはSource、既存依存、対象検証までを扱う。署名・notarization・利用者HOMEのインストール・Keychain登録・実Serverへの通信・外部接続はCoordinatorが具体的な対象と許可を確認して実行する。無断Git Commit／Pushは禁止。既存Node 24.14.0 Runtimeが必要な場合はCoordinatorが引き渡す。新規依存取得は不要。

## 受け入れ条件

- [x] 最新Bundleが最新の起動入口・登録/status実装を含み、isolated未登録状態でstatusが正常終了する
- [x] 署名必須・ユーザー範囲・既存データ保護を保持した実行可能なclean install入口と手順がある
- [x] 未登録／起動失敗を成功と見せず、登録とserviceの順序が分かる
- [x] 対象型検査・必要な少数のCLI／配布境界テストが成功する

## Coordinator Release Gate

完成Source Snapshotから0.1.1をBuildし、署名・notarizationの承認済み手順と素材を再確認する。Unsignedを正式配信しない。Bundle・CLI・checksum・公開Metadataを同じSnapshotに対応付けてからダウンロード先を更新する。実Server登録とサービス稼働、利用者画面の接続状態は親Gateで確認する。

## Attempt 1からの継続入力

partialを回収。CoordinatorがローカルProtocol Repositoryの固定Commit dd240325b2cff1594869460788cbfbdad0bd1488から既存TypeScriptでdistを再生成し、Worker Worktreeのnode_modules/@awop/protocolだけをそのpackage.jsonとdistへ更新した。古いinstalled dependencyが原因であり、Source pinの変更や外部取得は不要。現存差分を維持して型検査・対象テストを再開する。配布Buildには既存永続入力 local-artifacts/AWOP-05-10-F4-R1/unsigned/awop-runner-0.1.0/AWOP Runner.app/Contents/Resources/node を使える（仕様Repositoryの隣）。Build成果はWorktree内のignoredなDirectoryへ一時出力し、Coordinatorへ引き渡す。署名・notarizationやHOMEのinstallはまだ実行しない。

## Coordinator受入・Artifact引渡し

attempt 2のcompletedを回収。7 Pathの差分はSource Scope内。install CLIは既存の署名必須Lifecycleへ接続し、登録・未登録statusの既存接続を保持。未登録serviceの安全な手順表示を追加。型検査、Test Compile、対象4テスト、Nativeを含むBuild、unsigned配布Build・構造検証、diff checkに成功。Coordinatorが生成Bundleのbin/awop-runner statusを実行してexit 0、unregisteredを確認。外部通信と登録はしていない。

永続引渡し先は仕様Repositoryの隣のlocal-artifacts/AWOP-05-10-R6-C3/unsigned。unsigned ZIPのSHA-256は6bcb14b1aa38d6a54b648a2566cede6aa696870b7f922315a755d2adc2f2fe2f。Version 0.1.1、signed=false、notarized=false。署名・公開・利用者HOMEのinstallが完了したArtifactではない。親のRelease Gateが完了するまで保持し、Worker内の一時コピーは削除する。

有効なDeveloper ID署名identityは存在するが、確認できたProvisioning Profileは2件ともAWOPSandboxHost用でapp.awop.runnerを許可しない。Runner用Profileの場所または用意について利用者へ質問済み。Staging接続を希望し、Staging側確認は利用者自身が行うとの回答を受けた。未承認のStagingアクセスを行わず、親を未完了に維持する。
