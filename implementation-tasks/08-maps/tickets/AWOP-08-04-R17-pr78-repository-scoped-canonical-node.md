# AWOP-08-04-R17: PR #78 Repository別Canonical Node境界

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 種別：PRレビュー追補
- 対応要件：`requirements/08-maps.md` §13.3、§13.10〜§13.12、`decisions/0006-w4-project-membership-and-map-version-boundaries.md` §2
- 対応AC：AWOP-08-04親TicketのAC-09
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-R13、AWOP-08-04-R14、AWOP-08-04-R15、AWOP-08-04-R16

## 目的

同じProjectに複数Repositoryがある場合、Repository Root相対Pathだけが同じNodeを同一Canonical Nodeへ統合しないようにする。Repository Map／Code GraphのNode識別と永続化LookupをRepository境界へ揃え、Task Impact、Version Snapshot、Edgeが別RepositoryのNodeを参照しない状態を確立する。

## Group実装境界

Group ID、Integration target、Group BranchはR9〜R16と同じ`AWOP-08-04-PR78-FOLLOWUP`／`main`／PR #78専用Branchとする。R17受入後にR18を開始し、R17とR18のWrite Scopeを同時に実行しない。

## Write Scope

- `prisma/models/map-artifact-audit.prisma`
- `prisma/migrations/00000000000018_awop_08_04_repository_scoped_map_nodes/migration.sql`（新規）
- `src/control-server/analysis/baseline-map-draft.ts`（Repository-scoped identity契約が必要な場合の最小変更だけ）
- `src/control-server/persistence/baseline-draft-repository.ts`
- `tests/unit/awop-08-04-initial-baseline-contract.test.ts`（identity契約回帰だけ）
- `tests/integration/awop-08-04-baseline-draft-persistence.test.ts`
- `tests/integration/prisma-baseline.test.ts`（Schema／Migration replayの回帰だけ）
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-R17/`（新規Summaryのみ）

既存Migrationの編集、Generic Analyzerの増分契約、Task Impactの新規機能、画面／Route、既存Ticket状態、親Ticket、`EXECUTION_ORDER.md`は変更しない。R17受入後にR18が同じ永続化ファイルを変更するため、R17実行中はR18をdispatchしない。

## 対象

- [x] Canonical Nodeの一意性とLookupが`projectId`、`repositoryId`、`mapKind`、Repository内の識別Keyを同じ境界で扱う。実装方式は既存複合FK／Version Snapshot整合性を壊さない最小構成とする
- [x] Repository A／Bが同じ相対Path（Directory／File）を持つ場合、確定後の`MapNode` IDが異なる
- [x] 同一Repositoryで再度確定した同じ意味のNodeは既存のNode IDを再利用し、別RepositoryのNodeを再利用しない
- [x] MapVersionNode、MapEdge、親Node、carry-forwardの投影が対象RepositoryのCanonical Nodeだけを参照する
- [x] Node識別にLocal Runnerの絶対Path、Credential、Raw Sourceを追加しない

## 対象外

- Project間のデータ境界変更
- Nodeの意味判断、MERGED／RETIREDの新規Workflow、Task Impactの新規UI
- Generic AnalyzerのTree取得、増分解析の変更操作／範囲契約
- 既存Migrationの書換え、破壊的なData移行、画面／Route、PR自動Merge
- R18のEvidence metadata不変性／Repository-wide coverage、R19のBinding TTL lifecycle

## 受け入れ条件

- [x] 同一ProjectのRepository A／Bで同じ`src/index.ts`を含む初期Baselineを順にconfirmしたとき、DB queryでA／Bの`MapNode.mapNodeId`が異なることを確認できる
- [x] A→Aの再confirmではAのNode ID、B→Bの再confirmではBのNode IDがそれぞれ維持され、AのVersion／Edge／carry-forwardへBのNode IDが混入しない
- [x] Prisma Schemaと新規Migrationが同じRepository境界を表し、既存Migrationを編集せず、baselineからのreplayと`npm run db:validate`／`npm run db:generate`が成功する
- [x] 対象Unit／fake Integration、必要なSchema Integration、対象Typecheck／Lint、`git diff --check`が成功する
- [x] 実差分がWrite Scope内に限定され、R13〜R16の初期Baseline、Node状態、Task／Evidence provenanceを回帰させない

## 検証

- [x] 同一相対Pathの複数Repositoryを使うFocused Unit／fake Integration
- [x] 専用`awop_test` PostgreSQLでA／BのCanonical Node ID、Version Node／Edge、再利用、carry-forwardをqueryするCoordinator DB Gate
- [x] `npm run db:validate`
- [x] `npm run db:generate`
- [x] 対象Typecheck、対象ESLint
- [x] `git diff --check`

## 実装メモ

§13.3の相対Pathは各Repository Rootを基準とするため、Path文字列だけではProject内のRepositoryを越えた同一性にならない。§13.10の「同じ意味のNodeを作り直さない」は同一Repository内の継続利用を意味し、異なるRepositoryの同名Pathを無条件に統合する根拠にはしない。既存のProject複合FKとVersion／Edgeの整合性を保ち、識別Keyを単に別形式へ変換する場合も全Lookup、親参照、テストを同じ契約へ更新する。

## Coordinator受入記録

- [x] Worker Report、実差分、Acceptance Criteria、局所Validationを確認する
- [x] 専用PostgreSQL DB Gateで同一相対PathのA／B分離と同一Repository内の再利用を確認する
- [x] R17受入後にR18をREADYへ進める

受入Evidence（2026-09-05）：Worker Reportの局所Validationに加え、Coordinatorが専用`awop_test`の一時schemaでMigration replayと実DB Integration 17件（fake 14件、実DB 3件）を実行し、全件成功を確認した。`npm run db:validate`、`npm run db:generate`、`npm run typecheck:web`、対象ESLint、`git diff --check`も成功した。
