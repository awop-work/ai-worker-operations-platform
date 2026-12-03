# AWOP-13-19: current mainへのB-02廃止決定統合

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/13-decisions.md` B-02、`requirements/02-project-access.md`
- 対応AC：B-02廃止決定とcurrent `main`のProduct Schema／Source／Test整合Gate
- 依存：AWOP-13-14（DONE）、AWOP-13-18（DONE）、PR #42の`main`統合、PR #45のDecision Branch統合

## 目的

PR #42で`main`へ統合済みのWork Area／Capability契約を、PR #45で承認済みのB-02廃止決定に合わせて前方互換のMigration履歴を保ちながら撤去する。Decision文書の`main`統合時に、廃止済みProduct実装が残らないSnapshotを作る。

## 承認済み前提

- B-02はAWOP-13-14で「Capabilityを設けない」方針として承認済みである
- User、Task、Task GroupにCapabilityまたはrequired Work Areaを保存せず、技術領域を担当候補、割当、受領条件に使わない
- 既存Migration `00000000000008_awop_02_04_work_area_capability_contract`は統合済み履歴なので編集・削除しない
- Schema撤去は新しい前方Migrationで行い、既存Dataまたは開発DBへ本Ticket中にMigrationを適用しない

## Write Scope

- `prisma/schema.prisma`のWork Area／Capability modelと既存model上の関連Fieldの削除
- `prisma/migrations/00000000000009_remove_work_area_capability/migration.sql`の新規追加
- `src/control-server/persistence/work-area-capability-contract.ts`の削除
- `tests/unit/awop-02-04-work-area-capability-contract.test.ts`の削除
- `tests/integration/prisma-baseline.test.ts`の前方Migration table-state整合Testに直接必要な最小修正
- `implementation-tasks/summaries/tickets/13-decisions/AWOP-13-19/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Workerは本Ticket、`implementation-tasks/EXECUTION_ORDER.md`、AWOP-02-04とD0〜D3のTicket、要件、ADR、Decision文書、過去Summary、既存Migrationを変更しない。CoordinatorがDecision Branch統合と進捗Metadataの競合解消を担当する。

## 対象

- [x] `User`、`Project`、`Membership`からWork Area／Capability専用Relationを削除する
- [x] `WorkArea`、`UserCapability`、`CapabilitySet`、`CapabilitySetWorkArea` modelをPrisma Schemaから削除する
- [x] 既存`00008`を保持したまま、4 Tableを外部Key依存順にDropする`00009`前方Migrationを追加する
- [x] Work Area／Capability専用のProduct契約SourceとUnit Testを削除する
- [x] 変更内容、Validation、残した履歴参照、Data削除Riskを新規Summaryへ記録する

## 対象外

- Role／Permission、Membership、明示Assignee、Claim、Lease、Queue、Runner／Repository Bindingの仕様または実装変更
- Skill、Proficiency、Tag、自動Matching、一括割当、Rule Engine等の代替機能
- 既存Migrationの編集・削除、MigrationのDB適用、既存DataのBackfillまたはReset
- AWOP-02-04とD0〜D3のTicket状態、Decision文書、要件、ADR、実行順の更新
- 外部Service接続、GitHub操作、Commit、Push、PR作成

## 受け入れ条件

- [x] current `main`由来のProduct SchemaにWork Area／Capability modelまたはRelationが残っていない
- [x] Work Area／Capability専用Product Sourceと専用Unit Testが削除され、参照切れがない
- [x] `00008`が一字も変更されず、`00009`が`capability_set_work_areas`、`user_capabilities`、`capability_sets`、`work_areas`を依存安全な順序で削除する
- [x] Migration、過去Summary、CANCELED Ticket、Decision履歴以外の現行Product Code／Test／Schemaに廃止機能の実装参照が残っていない
- [x] 新しい代替機能、互換Layer、Feature Flag、依存Packageを追加していない
- [x] 変更がWrite Scope内に限定され、既存DataまたはDBへ破壊的操作を実行していない

## Worker検証

- [x] `npm run db:validate`
- [x] Prisma SchemaとMigration treeの構文・採番・Drop順確認
- [x] 変更境界に対応するUnit Test／Typecheck／Lint
- [x] `rg`でProduct Code／Test／SchemaのWork Area／Capability残存参照を確認し、履歴参照と現行実装を区別する
- [x] `git diff --check`
- [x] Secret、Credential、Token、`.env*`値が差分とSummaryに含まれないことを確認する

Repository全体の`npm run check`とDecision Branch統合後のBuild／TestはCoordinatorのIntegration Gateで一度だけ実行する。

## Coordinator実行記録

- Group：AWOP-13-19
- Integration target：`main`（開始時ref：`5bd0b1a2ecc3c05a1533e60760cbc026c81c6506`）
- Group Branch：`codex/awop-13-19-current-main-decision-integration`
- 所有者：Coordinator
- Base commit：`5bd0b1a2ecc3c05a1533e60760cbc026c81c6506`
- Product撤去Child Ticket：AWOP-13-19、担当WorkerはDispatch時に決定
- Decision統合元：PR #45 merge commit `9cf4d78218dfd0a08268523d6ef11dbdbb616d28`
- Branch名とrefはIntegration targetと異なることを確認済み

## Integration Gate

- [x] Worker成果の実差分、Write Scope、Acceptance Criteria、局所Validation、SummaryをCoordinatorが確認する
- [x] PR #45のDecision成果をGroup Branchへ統合し、AWOP-02-04 Ticketと`EXECUTION_ORDER.md`の競合を履歴を保持して解消する
- [x] AWOP-02-04とD0〜D3がCANCELEDであり、current `main`の受入済み履歴を消していないことを確認する
- [x] Group Branch最終Snapshotで`npm run check`と`git diff --check`を実行する
- [x] Conflict marker、未統合Path、廃止Product実装の残存、Secret混入がないことを確認する

## Coordinator検証記録

- 2026-08-31：Decision Branch統合後の`npm run check`で229件中1件が失敗した。`tests/integration/prisma-baseline.test.ts`が前方Migrationの`CREATE TABLE`だけを集計し、`00009`の`DROP TABLE`を反映しないことが原因である。外部Blockerではないため、同Ticketの変更要求として最小修正と対象Test再検証をWorkerへ返す
- 2026-08-31：attempt 2のHost Report送信は、Write Scopeの説明文が実Pathとしてparseされ、`tests/integration/prisma-baseline.test.ts`をScope外と判定したため失敗した。正式Ticketを明示Pathへ訂正し、Host生成済みReport artifactを変更せず再送してRuntime attemptを復旧する
- 2026-08-31：attempt 2のTest修正後、Node.js 24.14.0で`npm run check`が成功した。Testは229件中189件成功・40件skip・失敗0件、Web Buildも成功。既知のFile Size警告2件とEdge Runtimeの`node:crypto`警告以外に未解決事項はない
- 2026-08-31：`npm run check:decisions`は`origin/main`にも存在するAWOP-10-16のTicket ID重複2ファイルだけで失敗した。今回差分由来ではなく、標準`npm run check`の対象外であるため既存baselineとして記録する

## 実装メモ

このTicketは、承認済み廃止決定と既に`main`へ入ったProduct実装を整合させる統合Ticketである。履歴を消すために`00008`を削除せず、`00009`で前方に撤去する。Migration SQLの作成は認めるが、実DBへの適用やData Resetは行わない。
