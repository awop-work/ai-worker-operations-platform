# AWOP-08-04-C1: Baseline Draft lifecycleと確定

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.6から13.9
- 対応AC：AC-09
- 親チケット：AWOP-08-04
- 依存：AWOP-08-04-C0

## Write Scope

- `src/control-server/analysis/baseline-draft-lifecycle.ts`（新規）：初期解析Draftの保存・編集・提出・Project Admin確定の状態遷移、認可、楽観的Version検査のDomain境界だけを実装する
- `src/control-server/persistence/baseline-draft-repository.ts`（新規）：tasklessな初期解析DraftとそのVersion付き履歴をProject境界・DB Transaction内で保存するPort／Prisma Adapterだけを実装する
- `prisma/schema.prisma`（初期解析Draftの永続化に必要な最小Model／Project境界の関連だけ）
- `prisma/migrations/`（上記Modelに対応する新規Migrationだけ）
- `tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts`（新規）
- `tests/integration/awop-08-04-baseline-draft-persistence.test.ts`（新規）
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の`MapRoot` Version 0、Repository-bound `MapVersion`、Task-bound `MapChangeSet`、Map制約、Project認可、Audit Event契約は読み取り専用で再利用する。既存Map VersionのRepository／基準Commit／Source Digest必須性、既存MapChangeSetのTask必須性を緩めず、ダミーRepository・Task・空のCommit値でtaskless Draftを表現しない。Auditは既存の`AuditEventAppendPort`へ安全なMetadataだけを渡し、Audit契約自体は変更しない。`src/control-server/analysis/change-set-draft.ts`と`change-set-draft-ingress.ts`の既存Task向け契約、画面/API、Analyzer本体、Runner Transport、既存Test／Summary、`package.json`、既存tsconfig、新しいTicket固有tsconfig、Ticket statusは変更しない。上記Scope外の接続やSchema設計判断が必要な場合は実装を広げずCoordinatorへ返す。

## 目的

Baseline Map Draftの保存・修正・提出とProject AdminによるVersion付き確定を競合安全に管理する。

## 対象

- [x] Baseline Map Draftの保存、修正、提出を実装する
- [x] Project AdminだけがBaseline確定できるようにする
- [x] 操作者、変更前後、理由、日時、Versionを履歴化する
- [x] 同時編集とstale Draftを拒否する

## 受け入れ条件

- [x] Draftを自動でBaselineへ反映しない
- [x] Member確定とstale Version確定を拒否する
- [x] すべての修正と確定を履歴から追跡できる

## 検証

- [x] Draft状態遷移と権限Unit Test
- [x] 同時編集と確定のDB Integration Test

## Coordinator Review

Worker Report、Summary、実差分を確認し、変更Pathが本TicketのWrite Scope内であることを確認した。`db:validate`、`db:generate`、`typecheck:web`、対象Unit／Integration Test、対象Lint、`git diff --check`は成功している。Workerが記録したRepository-wide `tsconfig.spikes`失敗はScope外の既存extensionless alias解決エラーであり、Integration Gate／PR CIへdeferする。

専用Container `awop-local-postgres` のhealthy状態、loopback公開、`awop_dev`／`awop_test`分離を確認した。Forward Migrationを両Databaseへ適用し、`awop_test`上で作成・編集・stale Version拒否・提出・Project Admin確定・履歴4件・別Project境界を実DBで確認し、合成Fixtureをcleanupした。Draft操作がBaseline Mapへ自動反映されないことは変更範囲と実装差分で確認した。
