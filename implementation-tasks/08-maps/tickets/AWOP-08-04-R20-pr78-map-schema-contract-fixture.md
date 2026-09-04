# AWOP-08-04-R20: PR #78 Repository-scoped MapNode Schema契約Fixture追随

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：0.5人日
- 種別：Integration Follow-up
- 対応要件：`requirements/08-maps.md` §13.3、§13.10〜§13.12、`docs/adr/0006-w4-project-membership-and-map-version-boundaries.md` §2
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
- `implementation-tasks/summaries/AWOP-08-04-R20/`（新規Summaryのみ）

Prisma Schema／Migration、R17〜R19のProduct code、既存Integration Test、他のUnit Test、既存Ticket、親Ticket、`implementation-tasks/EXECUTION_ORDER.md`、`package.json`は変更しない。同時進行TicketとのWrite Scope重複を作らない。

## 対象

- [ ] `MapNode`のSchema契約Testが`repositoryId`をCanonical identityの構成要素として検証する
- [ ] `@@unique([projectId, repositoryId, mapKind, identityKey])`を現行契約として検証する
- [ ] Project／MapVersionNode／MapChangeSet／TaskImpactなど既存のSchema関係検証を維持する
- [ ] R17のSchema／Migration／永続化実装や他のProduct契約を変更しない

## 対象外

- R17のRepository-scoped Node Product code、Schema、Migrationの変更
- R18のEvidence／coverage契約、R19のBinding TTL lifecycleの変更
- Mapの新規機能、画面／Route、外部Git操作、PR自動Merge
- Repository全体Full Checkの子Ticket内での機械的な再実行（最終Integration GateはCoordinatorが担当する）

## 受け入れ条件

- [ ] 現行`MapNode` Schema契約を検証する対象Unit Testが成功する
- [ ] 旧来のRepository非分離一意制約を期待するAssertionが残っていない
- [ ] 既存のMap関連Schema／relation契約検証を回帰させない
- [ ] 実差分がWrite Scope内に限定され、Prisma Schema／MigrationやProduct codeへ変更がない
- [ ] Ticket固有の局所Validation、対象Lint、`git diff --check`が成功する

## 検証

- [ ] `npm run build:spikes`
- [ ] `node --test dist/spikes/tests/unit/awop-08-01-map-schema-contract.test.js`
- [ ] `npm run typecheck:spikes`
- [ ] 対象Unit TestのESLint
- [ ] `git diff --check`
- [ ] R20受入後のRepository-wide `npm run check`はCoordinatorが最終Snapshotで一度実行する

## 実装メモ

最終`npm run check`では、対象Testが`@@unique([projectId, mapKind, identityKey])`を期待した一方、現行Schemaは`@@unique([projectId, repositoryId, mapKind, identityKey])`を定義しているため失敗した。修正は契約Fixtureの期待値更新に限り、R17のRepository境界を緩和する後方互換処理やSchema変更を追加しない。FixtureにCredential、Raw Source、絶対Path、秘密情報を追加しない。

## Coordinator受入記録

- [ ] Worker Report、実差分、Acceptance Criteria、局所Validationを確認する
- [ ] R17のRepository-scoped Schema契約を維持した対象Test成功を確認する
- [ ] R20受入後にRepository-wide `npm run check`を実行し、PR #78の最終Integration Gateへ反映する
