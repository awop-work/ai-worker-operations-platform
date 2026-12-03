# AWOP-12-02-C0: Control Plane E2E Fixture

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：[12 受け入れシナリオ](../../../requirements/12-acceptance-scenarios.md) AC-02、AC-03、AC-05、AC-20
- 対応AC：AWOP-12-02親のControl Plane側AC
- 親チケット：[AWOP-12-02](./AWOP-12-02-e2e-fixtures.md)
- 依存：AWOP-01-03、AWOP-01-11、AWOP-02-02、AWOP-02-03、AWOP-02-07、AWOP-04-01
- 所有Repository：`awop-control-plane`

## 目的

複数User、Role、Permission、Project、Task、Gateを同じ初期状態へ安全に再生成できるControl Plane用Fixtureを作る。

## Write Scope

- `tests/fixtures/awop-12-02-control-plane/`
- `tests/unit/awop-12-02-control-plane-fixture.test.ts`
- `tests/integration/awop-12-02-control-plane-fixture.test.ts`
- `implementation-tasks/summaries/tickets/12-acceptance-scenarios/AWOP-12-02-C0/`（Host回収が生成するSummaryだけ）

本番Applicationコード、Prisma Schema／Migration、既存Fixtureの削除、Git／Runner接続、Credential／Secret、他Ticket・README・EXECUTION_ORDER・status・mainは変更しない。既存Fixtureの再利用が必要な場合はCoordinatorへ返す。

## 受け入れ条件

- [x] User／Role／Permission／Project／Task／Gateの最小Fixtureを決定的に生成できる
- [x] 同じFixtureを二回初期化しても前回のDB状態・ID・順序へ依存しない
- [x] Projectをまたぐ参照と権限拒否の否定データを生成できる
- [x] Test終了時にFixtureが残らず、Credential／Secretを保存しない

## 検証

- [x] 二回連続初期化Unit／Integration Test
- [x] Project分離と権限境界の否定Test
- [x] Cleanup後の残存確認

## Coordinator受入Evidence

- Attempt 3のReportを収集し、変更はFixture本体と専用Unit／Integration Testの3 Pathに限定され、現行Schemaに合わせたHumanGate kind／statusを含む状態で completed となったことを確認した。Attempt 2のexec_errorは実装差分を失わない形で復旧し、追加Scopeはない。
- `npm run typecheck:control-plane-tests`、対象ESLint、`npm run build:control-plane-tests:compiled`、対象Unit 4/4、`git diff --check` が成功した。
- Coordinatorが専用loopback `awop_test`で二回連続初期化、変更後状態の再生成、Project越境／権限否定、Cleanup後の残存確認を非Skipで1/1成功させた。Fixtureは現行 `human_gates` 制約に適合し、Credential／Secretを保存しない。
- Repository全体回帰はRuntime RepositoryのPR CIへ委譲する。
