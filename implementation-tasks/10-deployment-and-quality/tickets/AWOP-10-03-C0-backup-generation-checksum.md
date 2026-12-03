# AWOP-10-03-C0: DB・Artifact Backup世代とChecksum

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1、18.3、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-17、20.1
- 親チケット：AWOP-10-03
- 依存：AWOP-09-08、AWOP-13-07、B-04 Revision 1、B-07

## 目的

DB SnapshotとArtifact一覧を同じ整合点のBackup世代へ対応付け、B-04の1日1回、直近3成功世代、削除記録、別鍵暗号化条件とともにChecksum、時刻、Version、検証結果を保存する。

## 対象

- [x] DB SnapshotとArtifact一覧を一世代へ対応付ける
- [x] Checksum、取得時刻、対象Versionを保存する
- [x] 不完全世代を復元候補から除外する
- [x] 削除済みArtifactを新世代へ含めず、削除記録を同じ世代へ含める
- [x] VPS外送信前にBackupを別鍵で暗号化する

## 受け入れ条件

- [x] DBだけ／Artifactだけの世代を復元候補にしない
- [x] Backup世代から対象Versionを追跡できる
- [x] 破損検出用Checksumを保持する
- [x] 同じ整合点のDB／Artifact世代だけを成功世代として確定し、削除記録を復元候補へ引き継ぐ

## 検証

- [x] Backup生成／Checksum Test
- [x] B-04の日次、同一整合点、削除済みArtifact除外、削除記録、別鍵暗号化のTest

## B-07反映

B-07 Revision 1で承認したVPS外Backup先はAmazon S3 StandardのAsia Pacific (Tokyo)、Region code `ap-northeast-1`である。C0はこの宛先を世代Metadataと検証条件へ反映するが、Bucket、IAM、Credential、外部接続、Backup Data Uploadは作成・実行しない。送信時はB-04の別鍵暗号化を先に行い、宛先、Data範囲、費用、副作用の個別明示承認を確認する。

## Coordinator受入記録（2026-09-08）

attempt-01 Report／Summaryと実差分を確認し、変更が本TicketのWrite Scope内であることを照合した。Backup世代の同一整合点、対象Version、Checksum、削除済みArtifact除外・削除記録、Project scope、別鍵AES-256-GCM、B-07宛先Metadataを確認した。WorkerのUnit 7/7、TypeScript、ESLint、Prisma baseline（2 passed／2 skipped）、`git diff --check`に加え、Coordinator側で`prisma generate --schema=prisma`、専用`awop_test`への新規Migration deploy、C0 Integration 5/5を実行して成功した。日次実行・3世代保持・4世代目削除・失敗時保持・削除記録再適用の運用処理はC1の責務として継続する。C0を受入し、TicketをDONEとした。

## Write Scope

- `prisma/models/backup.prisma`（新規、Backup generation metadata／同一整合点のDB Snapshot・Artifact manifest対応付けだけ）
- `prisma/schema.prisma`（Project／RestoreGenerationとの必要最小Relation追加だけ）
- `prisma/migrations/`配下の本Ticketで新規作成するforward-only migration 1件
- `src/control-server/backup/`（新規、同一整合点の世代生成／Checksum／不完全・削除済みArtifact除外／別鍵暗号化境界／S3宛先Metadataだけ）
- `tests/unit/awop-10-03-c0-backup-generation.test.ts`
- `tests/integration/awop-10-03-c0-backup-generation.test.ts`
- `tests/integration/prisma-baseline.test.ts`（本Ticket migrationのbaseline追随だけ。必要な場合のみ）
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-03-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存Artifact Repository／lifecycle／Audit実装、Restore実装、S3 Bucket／IAM／Credential／外部接続、既存Migrationの改変、Package、共有tsconfig、Ticket状態、`implementation-tasks/README.md`、`implementation-tasks/EXECUTION_ORDER.md`、他Ticketは変更しない。B-04／B-07の承認値をSynthetic Fixture／Mockで検証し、外部Resource作成・Uploadを行わない。新規Pathまたは共有設定が必要と判明した場合は、実装を広げず必要最小Pathと理由をpartial ReportでCoordinatorへ返す。
