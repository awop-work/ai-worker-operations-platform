# @awop/runner

AWOP Local RunnerのSource、Runner固有設定、Security処理、native Keychain bridgeを所有するnpm workspace Packageです。Phase 3では、別Repositoryへ移してもSource変更を必要としないPackage境界をこのDirectory内に作ります。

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

`build:runner`は先に`@awop/protocol`をBuildし、その公開成果物を参照してRunnerをCompileします。`@awop/runner`自身の`build` ScriptはPackage内のTypeScript Compileとnative buildだけで完結し、Repository rootのBuild Toolを呼び出しません。macOSではSwiftのKeychain bridgeも`src/local-runner/dist/native/keychain-bridge`へBuildします。

## awop-runner Repositoryへの移設条件

物理Repository作成後は、このPackageをRepository rootへ移して独立した`package-lock.json`を生成します。Runner Sourceはすでに`@awop/protocol`の公開Package APIだけを参照しているため、移設のためのSource import変更は行いません。

移設後のRepositoryは少なくとも次を所有します。

```text
awop-runner/
├── *.ts
├── native/
├── package.json
├── package-lock.json
└── tsconfig.json
```

`@awop/protocol`はworkspace参照ではなく、Release Policyで承認した公開Versionへ固定します。別Repository側のCIでは`npm ci`、`npm run typecheck`、`npm run build`をRepository単独で実行し、Control Plane RepositoryのCheckoutを前提にしません。

## 配布Pipeline

`requirements/05-local-runner.md`で要求される本番配布物は、単なるTypeScript buildではありません。別Repository化とあわせて次を実装する必要があります。

- signed / notarized Runner Host bundle
- 固定Node.js 24 runtimeの同梱
- Version付きZIP
- LaunchAgentのinstall / update / uninstall lifecycle
- macOS Keychainを使うDevice Credential管理
- Release Artifactの生成・検証・公開

現在のworkspace化はSource / Dependency / Build境界を分離する段階です。署名、notarization、Node runtime同梱、Version付きZIP、独立Release Pipelineはまだ完了していません。
