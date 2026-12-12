# AWOP-08-04-R24: PR #78 MapNode Repository境界とNULL一意性の修正

- 状態：DONE
- 優先度：P0
- 見積もり：2.5人日
- 種別：PRレビュー追補
- 対応要件：`requirements/08-maps.md` §13.3、§13.10〜§13.12、`decisions/0006-w4-project-membership-and-map-version-boundaries.md` §2
- 対応AC：AWOP-08-04親TicketのAC-09、R17のRepository-scoped Canonical Node契約
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-R21、AWOP-08-01-C0、AWOP-08-01-C1、AWOP-08-01-C2

## 目的

Repository-scopedなCode Graph NodeとProject内でRepositoryに依存しないImpact Nodeを、DBのForeign Key、MapKind制約、NULLを含む一意性、既存データ移行まで一貫したSchemaとして確立する。

## Group実装境界

Group ID、Integration target、Group Branchは既存のPR #78追補と同じ`AWOP-08-04-PR78-FOLLOWUP`／`main`／PR #78 Source Branchとする。R21受入後にR22／R23と並行して開始できるが、Schema／Migrationを共有する別Ticketは同時にdispatchしない。

## Write Scope

- `prisma/schema.prisma`
- `prisma/models/map-artifact-audit.prisma`
- `prisma/migrations/00000000000019_awop_08_04_map_node_identity_integrity/migration.sql`（新規）
- `tests/unit/awop-08-01-map-schema-contract.test.ts`
- `tests/integration/awop-08-01-map-migration.test.ts`
- `tests/integration/awop-08-04-map-node-identity-migration.test.ts`（新規）
- `tests/integration/awop-07-01-conflict-input-scope.test.ts`（既存RCG Fixture適合のみ）
- `tests/integration/awop-07-01-conflict-snapshot-read.test.ts`（既存RCG Fixture適合のみ）
- `tests/integration/awop-07-02-conflict-snapshot-reservation-scope.test.ts`（既存RCG Fixture適合のみ）
- `tests/integration/awop-07-02-conflict-snapshot-task-scope.test.ts`（既存RCG Fixture適合のみ）
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-R24/`（新規Summaryのみ）

既存Migration（特にMigration 18）、Map投影の意味、Draft／Analyzerの実装、画面／Route、既存Ticket、`implementation-tasks/EXECUTION_ORDER.md`、`package.json`は変更しない。既存Integrationの変更は新しいDB制約に適合するRepository IDの補充に限る。

## 対象

- [x] `REPOSITORY_CODE_GRAPH`のMapNodeは非NULL `repository_id`を持ち、`(project_id, repository_id)`のRepository複合Foreign KeyとMapKind整合CHECKで保護する
- [x] `IMPACT`のRepository-independent MapNodeはNULL `repository_id`を許容し、Project／MapKind／identityKeyの一意性をNULLでも適用する
- [x] Repository-scoped一意性とRepository-independent一意性を別のDB Indexとして成立させ、同じProjectの同じIdentityでNULL行を複数作れないようにする
- [x] Migration 18適用済みの既存行を調査し、MapVersionからRepositoryを一意に復元できるCode Graph Nodeはbackfillする。未参照または複数Repositoryにまたがる行は、部分適用せず明示的にfail/rebuild手順を示して停止する
- [x] 既存のMapNode Schema／Map関連Integration Fixtureを新しい境界へ追随させ、実DB回帰を追加する

## 対象外

- Migration 18の書換え、既存行の無確認な削除・上書き
- Project間のCanonical Node境界変更
- Nodeの意味判断、MERGED／RETIRED Workflow、Task Impactの新規機能
- Generic Analyzer、Draft lifecycle、画面／Route、PR自動Merge
- DB Credentialや本番データへの接続・送信

## 受け入れ条件

- [x] RCG Nodeの存在しないRepository ID、NULL Repository ID、Impact Nodeの不正なRepository ID、未知MapKindをDBが拒否する
- [x] 同一Project／Repositoryの同一RCG identityは重複せず、異なるRepositoryの同一Pathは共存する
- [x] 同一ProjectのRepository-independent identityはNULL `repository_id`でも一意で、複数NULL行を作成できない
- [x] Migration 18後の既存Code Graph行について、復元可能な行のbackfillと、曖昧／未復元行のtransactional fail/rebuildを実DBで確認する
- [x] Prisma Schema、Forward Migration、generated client、既存Map／Conflict Integration Fixtureが同一のRepository／MapKind境界を表す
- [x] 実差分がWrite Scope内に限定され、R17の同一Repository再利用・別Repository分離・carry-forwardを回帰させない
- [x] Ticket固有のSchema／Migration／DB Integration、対象Unit、`npm run db:validate`、`npm run db:generate`、対象Typecheck／Lint、`git diff --check`が成功する

## 検証

- [x] `npm run db:validate`
- [x] `npm run db:generate`
- [x] 専用`awop_test` PostgreSQLでForward Migration、backfill、曖昧データのfail/rebuild、RCG／IMPACTの制約、NULL一意性を確認
- [x] `tests/integration/awop-08-01-map-migration.test.ts`と新規MapNode Migration回帰
- [x] 既存Map／ConflictのDB Fixture回帰
- [x] 対象Typecheck／ESLint
- [x] `git diff --check`

## 実装メモ

Migration 18は変更せず、Forward Migrationで修正する。Prismaの通常のnullable複合uniqueだけに依存せず、非NULLのRepository-scoped indexとNULL用のpartial unique（またはPostgreSQLの`NULLS NOT DISTINCT`相当）を明示する。Code GraphとImpactのMapKind／Repository関係は既存の二値MapKindを維持し、既存データの復元不能状態を黙って採用しない。

## Coordinator受入記録（2026-09-05）

Workerの実差分、Summary、Write Scopeを確認した。専用`awop_test` PostgreSQLで新規Migration回帰を実行し、4件すべて成功（正常backfill、曖昧／未参照行のMigration failとpartial backfillなし、FK／MapKind／NULL一意性、Migration 18非変更）を確認した。R24のDB Gate未実行というWorker未確認事項は解消済みである。
