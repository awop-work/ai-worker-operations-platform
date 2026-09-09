# @awop/runner

AWOP Local RunnerのSource、Runner固有設定、Security処理、native executable、配布処理を所有するnpm workspace Packageです。Phase 3では、別Repositoryへ移してもSource変更を必要としないPackage境界をこのDirectory内に作ります。

## 依存境界

Runner SourceのCross-boundary依存は`@awop/protocol`だけです。

- Runner内のModule間Importは相対`.js` specifierを使う
- Wire DTO、ID、Operation Identity、Health、Pairingなどは`@awop/protocol/*`を使う
- `src/shared`、Control Plane、Web Entry、Prisma、Next.js、Reactへ依存しない
- Repository rootの`@/src/...` aliasをRunner Sourceから使わない
- 相対Importで`src/local-runner`の外へ出ない
- bare packageをImportする場合は`src/local-runner/package.json`へDependencyを明示する
- Runner固有のRuntime ConfigurationとLog RedactionはこのPackage内で所有する

Architecture Boundary CheckはRunnerから`shared` / Control Plane / Web EntryへのImportに加えて、Repository root alias、Package外への相対Import、Package Manifestに未宣言のDependencyを拒否します。monorepoのhoistやroot設定に偶然依存したSourceを別Repositoryへ持ち出さないための境界です。

## Build

Repository rootから次を実行します。

```sh
npm run typecheck:runner
npm run build:runner
npm run start:runner
```

`build:runner`は先に`@awop/protocol`をBuildし、その公開成果物を参照してRunnerをCompileします。`@awop/runner`自身の`build` ScriptはPackage内のTypeScript Compileとnative buildだけで完結し、Repository rootのBuild Toolを呼び出しません。

macOSでは次のnative executableもPackage内でBuildします。

- `dist/native/keychain-bridge`: macOS Keychainアクセス境界
- `dist/native/runner-host`: signed App Bundleの`CFBundleExecutable`となり、Bundle内の固定Node.js runtimeへprocessを置き換えるHost

## awop-runner Repositoryへの移設条件

物理Repository作成後は、このPackageをRepository rootへ移して独立した`package-lock.json`を生成します。Runner Sourceはすでに`@awop/protocol`の公開Package APIだけを参照しているため、移設のためのSource import変更は行いません。

移設後のRepositoryは少なくとも次を所有します。

```text
awop-runner/
├── *.ts
├── native/
├── packaging/
├── package.json
├── package-lock.json
└── tsconfig.json
```

`@awop/protocol`はworkspace参照ではなく、Release Policyで承認した公開Versionへ固定します。別Repository側のCIでは`npm ci`、`npm run typecheck`、`npm run build`をRepository単独で実行し、Control Plane RepositoryのCheckoutを前提にしません。

現在のBuild CIはProtocolをnpm tarball化し、Runnerをmonorepo外へコピーしてそのtarballだけをInstallした状態でTypecheck / Buildを実行します。さらに同じstandalone packageから配布Bundleまで生成し、Repository rootのworkspaceやroot `node_modules`なしで配布境界が成立することを検証します。

## 配布Pipeline

`packaging/release.ts`はApple Silicon上のmacOS 26.x向け配布物を生成します。Node.js runtimeは`24.14.0`へ固定し、正式ReleaseではNode.js公式`node-v24.14.0-darwin-arm64.tar.gz`のSHA-256を検証してからBundleへ組み込みます。利用者側のNode.js事前Installには依存しません。

Build後のPackage Directoryで次を実行できます。

```sh
npm run release:bundle -- --node-runtime <node-runtime-root> --output <output-dir>
npm run release:verify -- --distribution <output-dir>/awop-runner-0.1.0
```

CIではsetup-nodeが用意した固定Versionのruntimeを使い、unsigned Bundle / Version付きZIP / SHA-256を構造検証します。正式Releaseでは`.github/workflows/runner-release.yml`を手動実行し、Node.js公式ArchiveをDownloadして固定checksumを再検証します。

正式Releaseの署名処理は次の環境値だけを受け取ります。

- `AWOP_RUNNER_SIGNING_IDENTITY`: macOS Keychain上のDeveloper ID Application identity名
- `AWOP_NOTARY_PROFILE`: `notarytool`のKeychain profile名

Code Signing Private Keyやnotarization credential本体をRepository、workflow YAML、Artifactへ渡しません。署名はnested Node binary / Keychain bridge / Runner Hostを内側から行い、App BundleをDeveloper ID Applicationで署名した後、`notarytool --keychain-profile`でnotarization、`stapler`でticket添付・検証を行います。

正式成果物は次の形です。

```text
awop-runner-<version>/
├── AWOP Runner.app/
│   └── Contents/
│       ├── Info.plist
│       ├── MacOS/awop-runner
│       └── Resources/
│           ├── app/
│           └── node/
├── bin/awop-runner
└── RELEASE-MANIFEST.json

awop-runner-<version>-darwin-arm64.zip
awop-runner-<version>-darwin-arm64.zip.sha256
```

GitHub Releasesは初期配布入口にしません。workflowのArtifactは運用担当が`awop.app`の正式配布領域へ移すための内部handoffです。

## Phase 3で残るもの

Source / Dependency / Build isolationと配布Bundle生成・署名・notarization手順はこのPackageへ実装済みです。Phase 3全体の完了にはなお次が必要です。

- `ka-akehi/awop-runner`物理Repositoryの作成とSource移設
- Runner Repository固有の`package-lock.json`とCI
- 外部から取得可能な`@awop/protocol` Versionへの固定
- Version Directory展開、atomic `current`切替、state migration、LaunchAgent登録を一体化したinstall / manual update lifecycle
- uninstall時のLaunchAgent / AWOP-owned state /対象Device Credential削除とServer失効確認
- signed / notarized実Artifactを生成して`awop.app`から配布する運用確認
