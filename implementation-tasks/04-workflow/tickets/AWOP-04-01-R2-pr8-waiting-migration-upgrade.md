# AWOP-04-01-R2: PR #8 WAITING migration upgrade修正

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/04-workflow.md` 7.1、`AWOP-01-10` existing VersionからのMigration
- 対応AC：AWOP-04-01のWAITING理由／解除操作、AWOP-01-10の既存DBから最新VersionへのMigration
- 関連親チケット：AWOP-04-01
- 依存：AWOP-04-01-R1

## 元PR Snapshot

- Repository：`awop-control-plane`
- Base：`b32fc9eff6fea139efd9586fff047f86758ab2e1`
- Source branch：`coordination/awop-04-01`
- Review対象Head：`f49ece756400d840476fe2544472f58268256b1c`
- Review：Control Plane PR #8、Review ID `5185508257`

## レビュー判定

| 指摘 | 分類 | 仕様根拠 | 対応 |
| --- | --- | --- | --- |
| migration 31が既存`WAITING` Taskの`waiting_info = NULL`のまま非NULL制約を有効化する | 必須修正 | REQ-04-07 7.1のWAITING lifecycle、AWOP-01-10の既存VersionからのMigration | 旧WAITING行を保持し、不明な旧待機理由は管理者による確認待ちとして構造化metadataへ明示backfillした後に制約を有効化する |
| 新規DBのCIでは上記upgrade経路を通らない | 必須修正 | AWOP-01-10の既存DBから最新VersionへのMigration Test | pre-31 schemaにWAITING Taskを置いてmigration 31を適用する専用PostgreSQL Testをrequired CIへ接続する |

## 目的

pre-31の既存DBにWAITING Taskがあっても、Taskと関連Recordを失わずmigration 31を適用でき、適用後のWAITING行がR1の永続化制約を満たすようにする。

## 対象

- [x] migration 31で既存WAITING Taskを明示的にbackfillした後、`tasks_waiting_info_state_consistency_check`を有効化する
- [x] 元のWAITING理由を復元できない旧行は、既存の閉じたWAITING metadata語彙を使い、Project Adminが確認するまで再開しない保守的な状態として扱う
- [x] pre-31 schemaのWAITING Taskとその関連Recordがmigration後も保持されることをPostgreSQLで検証する
- [x] upgrade TestをPR CIで必ず実行し、skipを許容しない

## 対象外

- WAITING表示状態、通常のWAITING reason、release action、Task state mutation APIの語彙変更
- pre-31に保存されていない待機理由の推測
- Taskや関連Recordの削除、WAITING以外への強制遷移
- AWOP-04-02の再開Controller、Human Gate、UI
- `NOT VALID`のまま制約検査を将来作業へ延期する回避

## 受け入れ条件

- [x] pre-31 schemaにWAITING Taskがあるsnapshotへmigration 31を適用できる
- [x] migration後のWAITING Taskに閉じた契約に適合する`waiting_info`があり、非WAITING Taskの`waiting_info`はNULLである
- [x] Taskと検証用に作成した関連Recordのidentityと参照関係がmigration前後で保持される
- [x] 制約追加後、WAITINGのNULL metadataと非WAITINGの非NULL metadataをDBが拒否する
- [x] required CI Gateがupgrade Testを1件以上実行し、fail／cancel／skip／todoが0である

## Write Scope

- `prisma/migrations/00000000000031_awop_04_01_task_lifecycle_mutation/migration.sql`
- `tests/integration/awop-04-01-R2-waiting-migration-upgrade.test.ts`（新規）
- `.github/workflows/ci.yml`

上記以外のApplication Source、Prisma model、migration 30以前、他PR branch、仕様RepositoryのTicket状態は変更しない。追加Pathが不可欠な場合は`partial` Reportで返す。

## Validation

- migration SQLの局所確認
- 専用PostgreSQL upgrade Test：pre-31のWAITING Task、関連Record保持、backfill metadata、両方向のCHECK制約
- `npm run db:validate`、`npm run db:generate`
- 対象Typecheck／Lint／Compiled Build
- `git diff --check`
- Repository全体回帰は更新後のControl Plane PR #8 CIを正本とする

## Coordinator Acceptance（2026-09-12）

attempt-01〜02のReport、Control Plane commit `eef351586b600de5e18c5a9214fba386101cda3c`の実差分、要件、受入条件を突合した。migration 31は制約追加前に旧WAITING行を`HUMAN_GATE / PROJECT_ADMIN / RESOLVE_HUMAN_GATE`の確認待ちmetadataへbackfillし、TaskをWAITINGのまま保持する。pre-31 schemaへTask、Execution、Task state historyを作成して31へupgradeする専用PostgreSQL Testで、関連Record保持、WAITING／非WAITINGのmetadata、両方向のCHECK制約を確認した。

Coordinatorの専用Local PostgreSQLで2/2、fail／cancelled／skipped／todo 0を確認した。PR #8 Head `eef351586b600de5e18c5a9214fba386101cda3c`のCI run `34684509941`は成功し、required R2 upgrade gateもsuccessで完了した。
