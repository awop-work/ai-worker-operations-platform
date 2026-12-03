# AWOP-12-02-C1: Runner E2E Fixture

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：[12 受け入れシナリオ](../../../requirements/12-acceptance-scenarios.md) AC-02、AC-09
- 対応AC：AWOP-12-02親のRunner／Git側AC
- 親チケット：[AWOP-12-02](./AWOP-12-02-e2e-fixtures.md)
- 依存：AWOP-05-02、AWOP-05-07、AWOP-05-10
- 所有Repository：`awop-runner`

## 目的

外部サービスへ接続せず、同じローカルGit状態とRunnerモードを再生成できるRunner用Fixtureを作る。

## Write Scope

- `tests/fixtures/awop-12-02-runner/`
- `tests/unit/awop-12-02-runner-fixture.test.ts`
- `tests/integration/awop-12-02-runner-fixture.test.ts`
- `implementation-tasks/summaries/tickets/12-acceptance-scenarios/AWOP-12-02-C1/`（Host回収が生成するSummaryだけ）

ローカルbare Git／Demo RepositoryとFixture専用のFake／実macOS Runner adapter選択だけを扱う。実GitHub／外部Repository／外部Service／Credential／Secret、本番Runner挙動、他Ticket・README・EXECUTION_ORDER・status・mainは変更しない。実macOS Runnerを使う経路は明示 opt-in とし、既定はFake Runnerとする。

## 受け入れ条件

- [x] 固定したローカルbare remoteとDemo Repositoryを毎回同じCommit／Map入力で生成できる
- [x] Fake Runnerと実macOS Runnerの選択が明示的で、既定値が外部接続を発生させない
- [x] 同じFixtureを二回初期化しても前回のWorktree／Git状態へ依存しない
- [x] Cleanup後にRepository、Worktree、Runner状態が残らずCredential／Secretを保存しない

## 検証

- [x] Git Commitと入力Versionの再現確認
- [x] Fake／実Runner modeの切替確認
- [x] Cleanup後の残存確認

## Coordinator受入Evidence

- 対象差分：`awop-runner/tests/fixtures/awop-12-02-runner/index.ts`、`awop-runner/tests/unit/awop-12-02-runner-fixture.test.ts`、`awop-runner/tests/integration/awop-12-02-runner-fixture.test.ts`
- Worker Report／Summary：`implementation-tasks/runtime/reports/AWOP-12-02-C1/attempt-01.json`、`implementation-tasks/summaries/tickets/12-acceptance-scenarios/AWOP-12-02-C1/20260913T032132Z-worker-2-attempt-01.md`
- 検証：対象Strict TypeScript compile、Unit／Integration 7件、`git diff --check` が成功。Fake既定、明示macOS選択、ローカルbare remote／Worktreeの再生成、Cleanup後の残存なしと秘密情報非保存を差分・テストで確認した。
- 補足：Runner全体の`npm run typecheck`は既存の`@awop/protocol`依存取得不能により環境制約。Runtime RepositoryのPR CIで再確認する。
