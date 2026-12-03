# AWOP-08-04-R12: PR #78 Migration baseline CI修正

- 状態：DONE
- 優先度：P0
- 見積もり：0.5人日（Migration replay検証の最小修正）
- 種別：PR CI追補
- 対応要件：なし（Migration／CI検証の整合）
- 対応AC：AWOP-08-04親TicketのAC-09、20.1共通安全確認
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-R11

## 目的

PR #78の最終Snapshotで`npm run check`を実行した際、`tests/integration/prisma-baseline.test.ts`が前方Migrationの`ALTER COLUMN ... SET NOT NULL`をreplayせず、現行Prisma Schemaとの一致を誤って失敗させる問題を修正する。既存Migrationの履歴とProduct実装は変更しない。

## Write Scope

- `tests/integration/prisma-baseline.test.ts`
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-R12/`（新規Summaryのみ）

既存Migration、`prisma/schema.prisma`、Product Source、他Ticket、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。既存Migrationを編集・削除せず、Migration replayの検証だけを現行DDLの意味に合わせる。

## 対象

- [x] `ALTER TABLE ... ALTER COLUMN ... SET NOT NULL`をreplayし、対象Columnの定義を現行Schemaと同じ`NOT NULL`へ更新する
- [x] 既存のTable／Constraint／Index／Foreign Key比較を弱めず、未知または不正なDDLは従来どおり安全に失敗させる
- [x] PR #78のR9〜R11で追加されたMigrationを含むforward migration treeを検証できる

## 対象外

- 既存MigrationまたはMigration履歴の編集・削除
- `prisma/schema.prisma`、Product Source、Map実装、DatabaseへのReset／Backfill
- Repository全体Checkの失敗を隠すskip、期待値緩和、CI設定変更
- PRの自動Merge、Force Push、別PRの修正

## 受け入れ条件

- [x] `tests/integration/prisma-baseline.test.ts`がR9〜R11のforward migrationを現行Schemaと正しく比較し、nullableと`NOT NULL`を区別できる
- [x] `npm run build:repository-maintenance`と対象のcompiled baseline testが成功する
- [x] 既存Migration、Schema、Product Sourceを変更せず、変更PathがWrite Scope内だけである
- [x] `git diff --check`が成功し、skipや比較条件の緩和で失敗を隠していない

## 検証

- [x] `npm run build:repository-maintenance`
- [x] `node dist/repository-maintenance/tests/integration/prisma-baseline.test.js`
- [x] `git diff --check`

## Coordinator受入条件

- [x] Workerの実差分、Summary、Acceptance Criteria、局所Validationを確認する
- [x] 最終Group Snapshotで`npm run check`を一度だけ再実行し、R11のMap変更を含む全体Checkが成功する
- [x] PR #78のHead更新後のCIを確認する

## 実装メモ

失敗はforward migrationの`baseline_drafts.analysis_binding_id`について、現行Schemaが`TEXT NOT NULL`、replay結果が`TEXT`となったもの。`00000000000014_awop_08_04_analysis_binding/migration.sql`は空の`baseline_drafts`への追加後に`SET NOT NULL`を行うため、検証parserがColumn属性変更を追跡する必要がある。

## Coordinator受入記録

- 2026-09-04: attempt-01の`completed` Reportを確認し、`_collect AWOP-08-04-R12`を実行した。実差分はWrite Scope内で、既存Migration、Schema、Product Source、他Ticketは変更されていない。
- Workerの`npm run build:repository-maintenance`、compiled `prisma-baseline` test（2件成功・2件skip）、対象ESLint、`git diff --check`の成功を確認した。`setNotNull` replayは対象Table／Columnの存在と重複適用を検証し、Foreign Key比較も維持している。
- CoordinatorがR11／R12を含む最終Group Snapshotで`npm run check`を一度実行し、Test 567件（518 pass、49 skip、fail 0）とWeb Buildを成功確認した。File Size 2件、既存Lint 1件、既存Edge Runtime warningは警告として残るが、失敗はない。
- 修正Snapshotを発生元BranchへPush後、PR #78のHead `1ba78f20274a4bec1063050c2cd514cd88bf29fb`に対するGitHub Actions run 554のLint／Unit Test／Typecheck／Buildを確認し、4件すべて`success`だった。
- 受入記録とWave進捗を含む最終Head `0b4fbadb11c014954c672643cabe7ad8626c2142`をPush後、GitHub Actions run 555のLint／Unit Test／Typecheck／Buildも確認し、4件すべて`success`だった。
