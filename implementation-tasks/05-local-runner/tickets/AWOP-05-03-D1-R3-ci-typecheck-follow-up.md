# AWOP-05-03-D1-R3: Native bridge CI TypeScript整合

- 状態：DONE
- 優先度：P0
- 見積もり：0.5人日（CI追補）
- 種別：CI失敗追補
- 対応要件：`requirements/05-local-runner.md` 8.1、8.6
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-05-03
- 対象Ticket：AWOP-05-03-D1-R2
- 依存：AWOP-05-03-D1-R2

## 目的

PR #57の最新Headで、Typecheck／Buildが`src/local-runner/native/keychain-bridge.ts`の`spawnSync` optionsに対するRepository全体の環境型定義エラーで失敗している。Native bridgeの実行時に継承環境を渡さない安全境界を維持したまま、CIの全体TypeScript／Buildへ適合させる。

## Write Scope

- `src/local-runner/native/keychain-bridge.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-03-D1-R3/`（新規Summaryのみ）

## 対象

- [x] `env: {}`相当の空環境実行時挙動を維持し、Credentialその他の親Process環境をbridgeへ継承しない
- [x] Repository全体TypeScript型定義に適合する最小修正を行う
- [x] 既存のNative bridge response、stdin境界、timeout、error fail-closedを変更しない

## 対象外

- Native bridgeのProtocol、Security.framework CRUD、Credential契約の変更
- `package.json`、Workflow、tsconfig、依存Packageの変更
- 実macOS Keychain Evidence、署名・notarization、PR Merge

## 受け入れ条件

- [x] `npm run typecheck`が成功する
- [x] `npm run build`が成功する、または失敗が今回のScope外であることをEvidenceへ明示する
- [x] 空環境の実行時境界が維持され、Credentialをargv、File、Environment、Log、Error、Summaryへ出さない
- [x] 変更がWrite Scope内で、`git diff --check`が成功する

## 検証

- [x] `npm run typecheck`
- [x] `npm run build`
- [x] `git diff --check`

## Coordinator Review

2026-09-01、PR #57のCommit `d0b2c96`に対するCIでTypecheckとBuildが失敗した。失敗ログは同一で、`spawnSync`の`env: {}`がRepositoryの`ProcessEnv`型にある必須`NODE_ENV`を満たさないという`TS2769`だった。LintとUnit Testは成功しており、実行時の空環境境界そのものを緩和せず、型表現だけを修正する必要がある。CI失敗は外部Blockerではないため、Ticketは`IN_PROGRESS`へ進めてWorkerで修正する。

2026-09-01、attempt-01のReportと実差分をCoordinatorが確認した。`{} as NodeJS.ProcessEnv`による型表現の最小修正で実行時の空環境を維持し、`npm run typecheck`、`npm run build`、対象Unit Test 13件、対象Lint、`git diff --check`の成功を確認した。R3の受入条件を満たすと判定する。
