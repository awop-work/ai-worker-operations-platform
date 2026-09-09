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

Hardened RuntimeではJIT実行が既定で制限されるため、Bundle内のNode executableだけに`com.apple.security.cs.allow-jit`を付与します。Runner HostとKeychain bridgeにはJITやUnsigned Executable MemoryなどのRuntime例外を付与しません。Distribution検証では固定Node Version確認に加えてHot loopのJavaScript Smoke Testも実行し、署名済みNodeがHardened Runtime下で実行できることを確認します。

LaunchAgentが実行する`bin/awop-runner`は独立したshell wrapperではなく、`AWOP Runner.app/Contents/MacOS/awop-runner`へのsymlinkです。Distribution検証ではsymlinkのcanonical targetが署名対象のRunner Hostそのものと一致することを確認します。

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

## Install / manual update / uninstall lifecycle

`installation-lifecycle.ts`は配布物検証と既存`LaunchAgent`境界を一つのuser-scope lifecycleへまとめます。OS / LaunchAgent操作は`RunnerInstallHostPort`のProduction defaultへ閉じ込め、回帰Testでは同じtransaction境界へFake Hostを注入してfilesystemとrollbackを検証します。

Initial installは署名・notarization済みDistributionだけを受理し、AWOP-owned `versions/<version>`へstagingしてから`current` symlinkをatomicに切り替えます。切替後にuser LaunchAgentを登録し、Runnerはstartup ruleどおり`PAUSED`から開始します。既存Installがある場合は上書きせず拒否します。

Manual updateは次の順序を固定します。

1. 新Distributionの署名・notarizationを検証する
2. 新Versionを既存Versionとは別Directoryへstagingする
3. 旧RunnerのLaunchAgentを停止する
4. AWOP-owned local stateをsnapshotする
5. 明示されたstate migratorを実行する
6. `current`を新Versionへatomicに切り替える
7. LaunchAgentを再登録し、新Runnerを`PAUSED`で起動する
8. 全工程成功後にstate snapshotを破棄する

migration、`current`切替、または新Version起動に失敗した場合は新Versionを削除し、`current`とstateを旧Versionへ戻します。旧Runnerは自動再起動しないため、安全停止状態のまま原因を確認できます。state migratorが未指定のVersion更新は成功扱いにしません。

UninstallはRunner停止後にServer側Runner失効を試行し、対象Device Credentialを削除してからAWOP-owned `current` / `versions` / `state`だけを削除します。Server失効を確認できなくてもLocal Runnerは`DISABLED`として扱い、利用可能扱いには戻しません。User Repository、Worktree、Git Credential、AI CLI Credentialを削除する処理は持ちません。

`installation-composition.ts`はこのLifecycleをProduction host向けに束ねます。対象RunnerのBindingからKeychain identityを固定し、`KeychainCredentialStore.delete`をDevice Credential削除Portへ接続します。Versionごとのstate migratorとServer失効PortはProduction hostから明示的に注入し、未指定やKeychain access failureを成功扱いにするfallbackは持ちません。既に対象Credentialが存在しない場合だけ、削除済みとして安全に扱います。

## Phase 3で残るもの

Source / Dependency / Build isolation、配布Bundle生成、署名・notarization手順、install/update/uninstallの安全なLifecycle境界まではこのPackageへ実装済みです。Phase 3全体の完了にはなお次が必要です。

- `ka-akehi/awop-runner`物理Repositoryの作成とSource移設
- Runner Repository固有の`package-lock.json`とCI
- 外部から取得可能な`@awop/protocol` Versionへの固定
- Production hostで実際のServer失効adapterとVersionごとのstate migratorを供給する運用実装（composition境界とKeychain削除adapterは接続済み）
- signed / notarized実Artifactを生成して`awop.app`から配布する運用確認
