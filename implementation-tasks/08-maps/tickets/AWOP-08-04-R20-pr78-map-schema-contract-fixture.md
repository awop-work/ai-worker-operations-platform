# AWOP-08-04-R20: PR #78 Repository-scoped MapNode Schema契約Fixture追随

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 種別：Integration Follow-up
- 対応要件：`requirements/08-maps.md` §13.3、§13.10〜§13.12、`decisions/0006-w4-project-membership-and-map-version-boundaries.md` §2
- 対応AC：AWOP-08-04親TicketのAC-09、R17のRepository-scoped Canonical Node契約
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-R19

## 目的

R17で`MapNode`のCanonical identityをRepository境界へ分離した後も、既存の`tests/unit/awop-08-01-map-schema-contract.test.ts`が旧来の`projectId`／`mapKind`／`identityKey`だけの一意制約を期待している。R19受入後の最終Repository-wide `npm run check`でこのFixtureの不整合が1件検出されたため、R17のfail-closedなRepository-scoped Schema契約を弱めず、契約Testだけを現行Schemaへ追随させる。

## Group実装境界

Group ID、Integration target、Group BranchはR9〜R19と同じ`AWOP-08-04-PR78-FOLLOWUP`／`main`／PR #78専用Branchとする。R19受入後にR20を単独dispatchする。

## Write Scope

- `tests/unit/awop-08-01-map-schema-contract.test.ts`
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-R20/`（新規Summaryのみ）

Prisma Schema／Migration、R17〜R19のProduct code、既存Integration Test、他のUnit Test、既存Ticket、親Ticket、`implementation-tasks/EXECUTION_ORDER.md`、`package.json`は変更しない。同時進行TicketとのWrite Scope重複を作らない。

## 対象

- [x] `MapNode`のSchema契約Testが`repositoryId`をCanonical identityの構成要素として検証する
- [x] `@@unique([projectId, repositoryId, mapKind, identityKey])`を現行契約として検証する
- [x] Project／MapVersionNode／MapChangeSet／TaskImpactなど既存のSchema関係検証を維持する
- [x] R17のSchema／Migration／永続化実装や他のProduct契約を変更しない

## 対象外

- R17のRepository-scoped Node Product code、Schema、Migrationの変更
- R18のEvidence／coverage契約、R19のBinding TTL lifecycleの変更
- Mapの新規機能、画面／Route、外部Git操作、PR自動Merge
- Repository全体Full Checkの子Ticket内での機械的な再実行（最終Integration GateはCoordinatorが担当する）

## 受け入れ条件

- [x] 現行`MapNode` Schema契約を検証する対象Unit Testが成功する
- [x] 旧来のRepository非分離一意制約を期待するAssertionが残っていない
- [x] 既存のMap関連Schema／relation契約検証を回帰させない
- [x] 実差分がWrite Scope内に限定され、Prisma Schema／MigrationやProduct codeへ変更がない
- [x] Ticket固有の局所Validation、対象Lint、`git diff --check`が成功する

## 検証

- [x] `npm run build:spikes`
- [x] `node --test dist/spikes/tests/unit/awop-08-01-map-schema-contract.test.js`
- [x] `npm run typecheck:spikes`
- [x] 対象Unit TestのESLint
- [x] `git diff --check`
- [x] R20受入後のRepository-wide `npm run check`はCoordinatorが最終Snapshotで一度実行する

## 実装メモ

最終`npm run check`では、対象Testが`@@unique([projectId, mapKind, identityKey])`を期待した一方、現行Schemaは`@@unique([projectId, repositoryId, mapKind, identityKey])`を定義しているため失敗した。修正は契約Fixtureの期待値更新に限り、R17のRepository境界を緩和する後方互換処理やSchema変更を追加しない。FixtureにCredential、Raw Source、絶対Path、秘密情報を追加しない。

## Coordinator受入記録

- [x] Worker Report、実差分、Acceptance Criteria、局所Validationを確認する
- [x] R17のRepository-scoped Schema契約を維持した対象Test成功を確認する
- [x] R20受入後にRepository-wide `npm run check`を実行し、PR #78の最終Integration Gateへ反映する

### Coordinator Evidence（2026-09-05）

- attempt-01の`completed` Reportと`implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-R20/20260904T215735Z-worker-1.md`を確認し、`_collect AWOP-08-04-R20`を実行した。変更は対象Schema契約TestとR20 Summaryだけで、Write Scope外のProduct code、Prisma Schema／Migration、他のTest、Ticket管理Pathへの変更はない。
- 対象TestのAssertionが`repositoryId`と`@@unique([projectId, repositoryId, mapKind, identityKey])`を検証し、既存のProject／MapVersionNode／MapChangeSet／TaskImpact relation契約を保持していることを実差分で確認した。
- Coordinator再検証で`npm run build:spikes`、`node --test dist/spikes/tests/unit/awop-08-01-map-schema-contract.test.js`（4/4）、`npm run typecheck:spikes`、対象ESLint、`git diff --check`が成功した。Repository-wide `npm run check`はR20受入後の最終Integration Gateとして実行する。
- R20受入後の最終`npm run check`は全580 Test中531 passed／0 failed／49 skippedで成功し、Lint／Typecheck／Buildも完了した。file-size Warning 2件、既存Lint Warning 1件、既存Next.js Edge Runtime Warning 1件のみで、R20起因のErrorはない。PR CIとmain統合後の親AC-09再確認は引き続き未実施である。
