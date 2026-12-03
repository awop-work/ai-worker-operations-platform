# AWOP-10-29-C1: Runner Testの最小保証集合整理

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 親チケット：AWOP-10-29
- 対応要件：既存要件・ACの保証を維持するTest整理（新規要件なし）
- 対応AC：なし（既存Product Testの最小集合化）
- 依存：AWOP-10-19-C2、AWOP-10-22、AWOP-10-25、AWOP-10-27
- Execution Repository：`awop-runner`

## 目的

RunnerのUnit／Integration Testを全件照合し、Local Runnerの機能保証に必要な最小集合を残す。Credential、Process／Permission、Transport、Task Execution、Concurrency、Map／Evidence、fail-closed／Recoveryの固有保証は保持し、同一観測を重複するCaseまたはTest基盤だけのCaseを根拠付きで削除する。

## Write Scope

- `tests/`
- `package.json`
- `tsconfig.test.json`
- `tsconfig.json`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-29-C1/`

## 対象

- [x] `tests/`の全Testを要件／AC、Runner境界、Security、Failure／Recoveryに分類する
- [x] 入口・前提・入力・観測が同一で、保持Testが完全に代替するCaseだけを削除する
- [x] Credential境界、Process安全停止、Transport protocol、Concurrency／Map整合、Evidence／Recoveryの固有保証は残す
- [x] `OperationJournal`などProduct lifecycleの状態保証をFixture／レビュー用に見えるという理由だけで削除しない
- [x] 削除に伴うscript／tsconfigの直接参照だけを更新し、Summaryに全件分類と削除理由を記録する

## 対象外

- `src/`、公開Runner Contract、requirements、正式Ticket
- `awop-control-plane`、`awop-protocol`、`awop-web`、中央仕様Repository
- Assertion弱体化、Skip追加、Test追加、実Credential／外部接続の使用
- `dist/`など生成物の手動削除

## 受け入れ条件

- [x] 全Testの保持・削除・未確認分類と削除EvidenceがSummaryにある
- [x] Local RunnerのProduct要件、Security／fail-closed、否定系、Concurrency／Recovery／Evidence保証を欠落させていない
- [x] 削除後のTest discovery、script、tsconfig、Fixture cleanupが壊れていない
- [x] C1のWrite Scope外に変更がなく、新規Testが追加されていない
- [x] 対象typecheck／build／Test入口、参照検索、Lint、`git diff --check`が確認できる

## 検証

- [x] Test登録数・Path・要件／AC対応の削除前後比較（322登録→318登録、49ファイルを保持）
- [x] `npm run typecheck`
- [x] 既存のRunner Test入口（Unit 283件、Integration 31件、全件成功）
- [x] 削除Path／Test名／scriptの稼働中参照検索
- [ ] `npm run lint`（`package.json`にscriptがなく、ローカルLint binaryもないため実行不可）
- [x] `git diff --check`

## Coordinator実行記録

- Group：AWOP-10-29
- Integration target：`main`
- Group Branch：`coordination/awop-implementation-maintainability-20260914`
- 所有者：Coordinator
- Worktree：Group Branchの`awop-runner` Runtime worktree

## Coordinator受入Evidence

- Worker-3のcompleted Reportを回収し、Runnerの実差分が対象3 Testだけであることを確認した。削除は、既存のcredential-contract／reauthentication／credential-boundary fixtureが同等以上に保証する3 Caseと、製品動作を検証しないliteral自己比較1 Caseに限定されている。`src/`、`package.json`、tsconfig、公開Contract、他Repositoryの変更はない。
- `npm test`（Unit 283件）、`npm run test:integration`（Integration 31件）、`npm run typecheck`、`npm run build`、登録数比較、削除参照検索、`git diff --check`は成功した。`npm run lint`はRunnerにscriptとlocal binaryがないため実行不可である。
