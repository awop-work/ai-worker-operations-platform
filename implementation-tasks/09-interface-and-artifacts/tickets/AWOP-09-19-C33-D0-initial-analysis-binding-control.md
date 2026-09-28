# AWOP-09-19-C33-D0: 初期解析前のRepository Runner Binding認可

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：[08](../../../requirements/08-maps.md) 13.7〜13.8
- 親：AWOP-09-19-C33
- 依存：AWOP-09-19-C27
- 所有Repository：`awop-control-plane`

## 目的

通常TaskのないProjectでも、初期解析を許可されたRunnerとRepositoryの組を確定し、古い組合せや別Projectの要求を拒否できるようにする。

## Write Scope

- `src/control-server/persistence/repository-runner-binding*` と初期解析の認可境界
- `src/control-server/analysis/initial-analysis.ts`のBinding再検証
- `src/auth/server-bootstrap.ts`の認可Composition
- `src/app/api/projects/[projectId]/repository-runner-bindings/`の登録・確認・解除Route
- `tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts`
- `tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts`
- `tests/integration/awop-09-19-c33-d0-repository-runner-binding.test.ts`
- `tsconfig.control-plane-tests.json`（対象TestのCompile登録のみ）
- `.github/actions/run-product-database-gates/action.yml`（対象専用DB Gateの登録に限る）
- 利用者向けの登録・解除手順に必要なControl Plane応答

## 対象

- [ ] Repository登録後・Task作成前にRunner OwnerがRepository Runner Bindingを認可・確認・解除できる既存境界を接続する
- [ ] Project、Repository、Runner、Binding、基準Branch、Remoteの一致と有効状態をServerで検証する
- [ ] 初期解析Commandは有効な組合せのみ配送し、古いBinding・別Project・別Runnerを安全停止する
- [ ] Source Code本文・Local Path・CredentialをControl Planeへ保存・返却しない

## 対象外

- Runner端末上のLocal Git Root登録・照合（C33-D1）、Task Worktree実行、Map確定

## 受け入れ条件

- [ ] Task履歴のないProjectで初期解析前のBindingを認可でき、許可済みRunnerへCommandを配送できる
- [ ] 別Repository／Runner／Project、解除済みBinding、古いSession・Restore Generationは拒否される
- [ ] 認可・再送・解除のUnit／Integration Testと必要な専用DB Gateが成功する

## 検証

- [ ] Typecheck、Lint、Build、`git diff --check`、対象Unit／Integration Test
- [ ] DBを使う境界は専用`awop_test`で確認する

## 実装メモ

既存のRepository Runner Binding永続化とC27の初期解析Command配送を使う。RunnerのLocal Pathを受け取るContractを新設しない。Protocol変更が不可欠と分かった場合はCoordinatorへ報告し、別所有Repositoryの変更をこのTicketで行わない。

## Coordinator Review（attempt-01）

RouteとUnit Testの局所検証は確認した。受け入れ条件が要求する専用DB Integration Testそのものが未作成で、認可・再送・解除のDB実経路が未確認。既存のInitial Analysis CommandにRepository Runner Binding IDが含まれない点も、Task作成前に登録したBindingとRunner端末のLocal Rootを照合する契約へ影響し得る。Workerに実DB Testと標準Gateを追加させ、ID相関の成立可否をProtocol境界まで調べる。C33-D0はIN_PROGRESSを維持する。

## Coordinator Review（attempt-02）

Integration Test 2件と標準DB Gateの追加を確認した。専用loopback `awop_test`で実行した結果、古いRestore Generationの否定系は成功したが、認可・再送・解除のTestは1件失敗した。別Repositoryの拒否を期待する箇所で、Fixtureの固定`bindingIdFactory`に起因するBinding IDのVersion競合を受けている。期待する拒否理由を実経路で確認できるようFixtureとTestを修正する。WorkerはProtocol変更不要と判断し、Runner側のLocal Root解決はC33-D1へ残した。C33-D0はIN_PROGRESSを維持する。

## Coordinator Review（attempt-03）

FixtureのBinding ID衝突は解消した。実DB再実行では古いRestore Generation拒否が成功し、認可・再送・解除Testは別Repositoryへの`authorize`が拒否されるという誤った期待で失敗した。同一ProjectのOwnerが別Repositoryを新たに認可することは可能であり、未認可の別Repositoryで初期解析を開始する時点で拒否すべき。実装の権限境界に合わせてTestを修正する。

## Coordinator Review（attempt-04）

未認可の別Repositoryで初期解析を拒否するTestへ修正された。専用loopback `awop_test`の再実行では当該経路を通過したが、最後のRunner Session閉鎖Fixtureが存在しない`updatedAt`を更新してPrisma Validation Errorになった。Schemaに合わせたFixture修正と専用DB Test全件の成功が必要。

## Coordinator Review（attempt-05）

Runner SessionのFixture修正後、Coordinatorが専用loopback `awop_test`でIntegration Test 2件を実行し、2件成功・skip 0件を確認した。WorkerのTypecheck、Build、Lint、Unit、DB Schema Validation、差分検査も成功。完了Reportを受け取り直して受入する。

## Coordinator Review（attempt-06）

完了Reportを回収し、実装・Test・標準DB Gateの9ファイルだけを`2028a59`へCommitした。専用DB Test 2件成功、Typecheck、Build、Lint、Unit、DB Schema Validation、差分検査を確認した。Local Rootの照合はC33-D1で受け入れる。
