# AWOP-09-06-R1: PR #93 Migration baseline CI修正

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：0.5人日（Migration replay整合の最小修正）
- 種別：PR CI追補
- 対応要件：なし（Migration／CI検証の整合）
- 対応AC：AWOP-09-06親TicketのAC-21、20.1共通安全確認
- 親チケット：AWOP-09-06
- 対象Ticket：AWOP-09-06-C1
- 対象PR：#93
- 依存：AWOP-09-06-C1

## 目的

PR #93 Unit Test CIで失敗した `tests/integration/prisma-baseline.test.ts` のMigration replayを修正する。Migration 24のSQL意味（Table、Column、Constraint、Index、Foreign Key、Credential非保持）を変更せず、既存baseline検証器が解釈できる形へ最小修正する。

## Write Scope

- `prisma/migrations/00000000000024_awop_09_06_policy_version_revocation_audit/migration.sql`
- `implementation-tasks/summaries/AWOP-09-06-R1/`（新規Summaryのみ）

既存のbaseline検証器、Prisma Schema、Product Source、他Migration、CI設定、他Ticket、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。既存の`PRIMARY KEY`制約の意味やCredential非記録境界を緩めない。

## Coordinator開始ゲート（2026-09-08）

- Group：AWOP-09-06、Integration target：`main`、PR Head Branch：`coordination/awop-09-06`、PR：#93、Head `b2a3ddf`。
- C0／C1と親の実差分・Acceptance Criteria・専用DB Evidenceを確認済み。#93はBuild／Lint／Typecheck成功、Unit Testの`prisma-baseline`だけがMigration 24の複数行`PRIMARY KEY`を解釈できず失敗した。
- これは外部Blockerではなく、C1 Migration Scopeに属するCI追補である。R1完了とPR Head CI成功まで親を`IN_PROGRESS`へ戻す。

## 対象

- [ ] Migration 24のPRIMARY KEY制約を既存baseline検証器が解析できるSQL形へ整える
- [ ] Table／Column／型／NULL許可／Constraint／Index／Foreign Keyの意味を維持する
- [ ] Credential／Tokenを追加・保存せず、既存のC1境界を維持する

## 対象外

- baseline検証器・CI設定・Prisma Schemaの変更
- 新しいMigrationやData backfill
- PR自動Merge・Force Push・別Ticketの修正

## 受け入れ条件

- [ ] `npm run build:repository-maintenance`とcompiled `prisma-baseline` testが成功する
- [ ] `npm run db:validate`と対象Migration検証が成功する
- [ ] 既存C1 Unit／Integration契約が維持される
- [ ] 変更がWrite Scope内だけで`git diff --check`が成功する

## 検証

- [ ] `npm run build:repository-maintenance`
- [ ] `node dist/repository-maintenance/tests/integration/prisma-baseline.test.js`
- [ ] `npm run db:validate`
- [ ] `git diff --check`

## 実装メモ

既存parserはCREATE TABLE内の各行を列または`CONSTRAINT ...`として解析する。Migration 24の`CONSTRAINT ...`と`PRIMARY KEY ...`を分離した2行記述が失敗原因であり、既存Migration 21と同様の1行制約記述を最小修正とする。
