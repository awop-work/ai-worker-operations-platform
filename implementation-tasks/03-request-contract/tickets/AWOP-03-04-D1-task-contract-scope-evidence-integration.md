# AWOP-03-04-D1: Task Contract Project Scope・Evidence・DB結合

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/03-request-contract.md` 6.4、`requirements/13-decisions.md` A-05、A-16
- 対応AC：AC-01、AC-21の許可範囲条件
- 親チケット：AWOP-03-04
- 依存：AWOP-03-04-D0、AWOP-02-02

## 目的

D0のTask Contract SchemaをProject Scopeと永続化へ接続し、RepositoryとEvidence参照が同一Projectの承認対象だけを指すことを保証する。

## Write Scope

- `src/control-server/persistence/task-contract-repository.ts`
- `tests/integration/awop-03-04-task-contract-scope-evidence.test.ts`
- `tsconfig.repository-remaining.json`の上記Source／Test include追加だけ
- `implementation-tasks/summaries/tickets/03-request-contract/AWOP-03-04-D1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の`contract_roots`、`contract_versions`、`contract_repositories`、`evidence`、`repositories`を定義する適用済みMigrationを再利用する。`prisma/schema.prisma`、既存Migration、新規Migration、`package.json`、D0 Schema、Approval、Contract Version採番・Digest検証・更新／削除拒否は変更しない。追加Scopeが必要な場合は実装を広げずCoordinatorへ返す。

## 対象

- [x] ContractをDBへ保存・取得する
- [x] 対象Repositoryが対象Projectへ属することを検査する
- [x] 参照EvidenceをProject Scope内で関連付ける
- [x] 許可範囲・禁止領域とProject参照を合わせて検証する
- [x] Project越境、Evidence越境を具体的な項目Errorとして返す
- [x] D0 SchemaとDBのIntegration Testを追加する

## 対象外

- Task ImpactとMap Node
- Human Gate実処理、Artifact本文
- 画面、Runner、Cancel、横断E2E

## 受け入れ条件

- [x] 対象Repositoryが対象Projectへ属する
- [x] Project外EvidenceをContractへ関連付けられない
- [x] 許可領域と禁止領域の矛盾を永続化前に拒否する
- [x] Contractと無関係な変更を許可範囲として解釈しない

## 検証

- [x] DB Integration Test
- [x] Project越境、Evidence越境、範囲矛盾の否定Test
- [x] D0必須Schemaとの結合Test
- [x] 専用Local PostgreSQLでMigration適用済みの非Skip実行とFixture Cleanupを確認
- [x] `npm run typecheck:repository-remaining`
- [x] `npm run build:repository-remaining`後、対象compiled Integration Testだけを実行
- [x] 対象Source／TestのESLint
- [x] `git diff --check`

## 実装メモ

D0のSchemaを唯一のContract構造として再利用し、DB専用の別Schemaを作らない。D1は、呼び出し側から渡されたContract Version識別子・Version番号・作成Metadata・Digestを既存Tableへ保存し、同一Transaction内でRepositoryとEvidenceのProject所属を検証して読み戻す最小Persistence境界を所有する。次Version採番、Digest生成／整合検証、既存Versionの更新／削除拒否、最新承認待ちVersionのRead契約はAWOP-03-05-D0へ残す。Evidence本文やMapはそれぞれの領域へ残す。

## Coordinator Review

- Worker Hostのattempt-02は、既存Worker Hostプロセスへ`TEST_DATABASE_URL`が引き渡されていないため、Codex実行前に`blocked`となった。これは実行環境の受け渡し不備であり、Ticketの業務依存Blockerとは判定しない。Ticketは`IN_PROGRESS`のまま保持する。
- Coordinator側で専用`awop_test`を使用し、現Headで`npm run build:repository-remaining`後のcompiled D1 Integration Test 6件を非Skip実行した。登録、Requester不一致、Repository越境、Evidence越境、範囲矛盾、無関係Field推測禁止が6/6成功し、失敗・skipはなかった。
- Test後にD1 Fixtureの接頭辞を持つ`users`、`projects`、`requests`、`contract_roots`、`contract_versions`、`contract_repositories`、`evidence`の残存件数を確認し、すべて0件だった。
- 2026-08-31 UTC：PR #54レビューで、ContractRootの`requesterUserId`と対象Requestの`requesterUserId`を永続化前に照合していないことが判明した。別Requesterの否定Integration Testを追加し、最新`main`との`tsconfig.repository-remaining.json`競合も解消する追補として再開する。
- 2026-08-31 UTC：PR #54再レビューのDB Evidence指摘に対し、現Headで6件の専用`awop_test`非Skip成功とFixture Cleanupを確認した。Requester照合を含むD1 AC・検証を確認済みで、未解決Blockerはない。
