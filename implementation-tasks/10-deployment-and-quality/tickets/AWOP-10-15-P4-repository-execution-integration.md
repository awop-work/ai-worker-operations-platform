# AWOP-10-15-P4: Repository全体のTypeScript実行経路統合

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 親チケット：AWOP-10-15
- 対応範囲：Package Script、統合Build／Test、移行後の全体検証
- 依存：AWOP-10-15-P1、AWOP-10-15-P2、AWOP-10-15-P3

## 目的

P1〜P3で移行したScriptとTestをPackage Scriptへ接続し、Repository全体を一つの再現可能なTypeScript Build／Test／Lint経路で検証できる状態にする。

## 対象

- `package.json`の移行対象Scriptと統合Build／Test Script
- `tsconfig.spikes.json`のJavaScript許可設定と移行済みSpike／TestのBuild対象
- 必要な最小限のPackage lockまたはignore設定
- 実行手順を記載する開発文書の旧`.mjs`コマンド／Path
- Repository全体の`.mjs`／`.js`棚卸しとSummary

## 対象外

- P1〜P3の実装差分、製品機能、Schema、Migration、安全Policyの変更
- 新しいRuntime依存Packageの追加。必要な場合はCoordinatorへ返す
- Commit、Push、PR操作

## 受け入れ条件

- [x] `npm run agents`、DB reset、file-size、Decision検査、Spike、Unit／Integration TestがBuild済み`.js`を実行する
- [x] `npm test`と`npm run check`が既存の安全なSkip／実DBOpt-inを維持して成功する
- [x] `npm run lint`がTypeScript ESLint configで成功する
- [x] 生成物を除く管理対象に`.mjs`がなく、意図しない管理対象`.js`もない
- [x] `git diff --check`、file-size検査、主要TypeScript型検査が成功する

## 検証

- [x] `npm run build`、`npm test`、`npm run check`
- [x] `npm run lint`、全TypeScript型検査、`.mjs`／`.js`棚卸し
- [x] 実DB未設定時のSkipとAgent Runtime隔離Test

## 実装メモ

P1〜P3の専用`tsconfig`と出力先を前提に、Package Scriptの順序を明示する。`dist/`、`.next/`、`coverage/`はGitへ追加しない。

## Coordinator Review

`w2-awop-10-15-p4-repository-execution-integration` attempt 2の実差分、Summary、Package Script、専用tsconfig、Test／Spike／Lint／Typecheck／Decision検査を確認した。`npm test`、`npm run test:spikes`、`npm run typecheck`、`npm run lint`、`npm run check:decisions`、Build済みSpike、実DB未設定時の安全拒否、管理対象の`.mjs`／意図しない`.js`棚卸し、`git diff --check`は成功している。

一方、Coordinatorが同じ`npm run check`を現Repositoryで再実行した結果、`check:file-size`が未StageのGit indexに残る旧`.mjs` 22件を`ERROR`としてexit 1になった。P4の正式Acceptance Criteriaである全体`npm run check`成功を確認できないため、P4は受入せず`IN_PROGRESS`とする。現Indexを変更しない隔離検証のFollow-up `w2-awop-10-15-p4-clean-index-verification` をDispatchし、成功Evidenceを取得するまでP4および親AWOP-10-15を完了扱いにしない。

`w2-awop-10-15-p4-repository-execution-integration` attempt 3のReport、Summary、実際のPackage／専用tsconfig／実行経路差分を再確認した。`npm run build:repository`、`npm test`（125件中108件成功、17件安全なSkip、失敗0件）、`npm run typecheck`、`npm run lint`、`npm run check:decisions`、`npm run test:spikes`、`git diff --check`、旧`.mjs`／`allowJs:true`の棚卸しが成功している。さらに、現Indexを変更しない隔離Clean Index検証で`APP_BASE_URL`をローカル用プレースホルダーとして指定した`npm run check`がexit 0となり、file-size、Lint、全TypeScript型検査、Test、Decision検査、Web Buildまで完了した。DB URL未設定時の安全なSkipも維持されている。現作業ツリーの未Stage差分はCoordinatorが変更せず、P4の統合結果と受入Evidenceを確認できたため、P4の受入条件を満たしたものとして状態を`DONE`へ更新する。
