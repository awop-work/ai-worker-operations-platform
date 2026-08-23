# AWOP-10-15-P3: 残りのTest、Runner Spike、ESLint設定のTypeScript移行

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 親チケット：AWOP-10-15
- 対応範囲：P1／P2以外の管理対象`.mjs`
- 依存：AWOP-10-14

## 目的

残るRunner／Resource Spike、共有契約Test、状態機械Test、ESLint設定をTypeScriptへ移行し、W1／W2の既存判定と安全なSkipを維持する。

## 対象

- `eslint.config.mjs`
- `scripts/spikes/awop-05-01-process-control/index.mjs`のCompatibility Adapterと、`awop-05-01-resource-and-environment-limits/index.mjs`
- `scripts/spikes/awop-13-04-runner-safety/index.mjs`
- `tests/integration/awop-05-01-resource-and-environment-limits/resource-and-environment-limits.test.mjs`
- `tests/integration/state-machine-test-harness-db.test.mjs`
- `tests/unit/awop-05-01-resource-and-environment-limits.test.mjs`
- `tests/unit/operation-identity.test.mjs`
- `tests/unit/runtime-configuration.test.mjs`
- `tests/unit/shared-contracts.test.mjs`
- `tests/unit/state-machine-test-harness.test.mjs`
- `tests/unit/structured-logging.test.mjs`
- 上記をBuildする専用`tsconfig`とSummary

## 対象外

- `package.json`の全体Script統合。これはP4で行う
- `src/`の共有契約、Runner本体、Database Schema、Migration
- Resource制限の未確認範囲を成功扱いにすること、実macOSの権限や外部通信設定の変更

## 受け入れ条件

- [x] 対象Spike、Test、ESLint設定がTypeScript経路で型検査またはBuildできる
- [x] Resource制限の`APPLIED`／`UNAVAILABLE`／`DISABLED`とCredential／外部Networkのfail-closed判定を維持する
- [x] State machine、structured logging、operation identity、runtime configuration、shared contractの既存Test結果を維持する
- [x] ESLintがTypeScript設定を読み込み、既存のLint対象とIgnore設定を変えずに起動する
- [x] 旧`.mjs`を残した二重実装、生成物のGit追跡、Scope外変更を作らない

## 検証

- [x] 専用`tsconfig`の`tsc --noEmit`またはBuild
- [x] 対象Unit／Integration TestとRunner safety／Resource Spike
- [x] `npx eslint .`または対象PathのESLint
- [x] `npm run check:file-size`相当、`git diff --check`

## 実装メモ

既存P1 process-controlの実装とP4 Resource Spikeの間にあるCompatibility Adapterは、実装を二重化せずBuild後の直接Importへ整理する。ESLintのTypeScript config loaderが既存の依存関係で利用できない場合は、依存追加を勝手に行わずBlockerとしてReportする。

## Coordinator Review

Worker-3の実差分、Report、Summaryを確認し、P3を受入した。`tsconfig.repository-remaining.json`のstrict NodeNext型検査とBuild、対象Unit 39件、Resource／State Machine Integration 2件（専用DB未設定の1件Skip）、Resource SpikeのMemory `UNAVAILABLE`／Runner `DISABLED`、Runner Safety Spikeの`PASS_WITH_BLOCKERS`、対象ESLint、`git diff --check`をCoordinatorが再実行して成功した。P3対象の旧`.mjs`とP4用Compatibility Adapterは削除され、生成物はGit未追跡で、Reportの変更Pathもwrite_scope内だった。専用DBとmacOS Seatbelt／Loopbackの未確認は成功扱いせず、P4統合および既存の安全判定へ引き継ぐ。
