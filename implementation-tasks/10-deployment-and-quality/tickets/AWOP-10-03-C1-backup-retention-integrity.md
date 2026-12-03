# AWOP-10-03-C1: Backup保持・整合検査・外部保存境界

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1、18.3、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-17、20.1
- 親チケット：AWOP-10-03
- 依存：AWOP-10-03-C0、B-04 Revision 1、B-07

## 目的

承認済みB-04 Revision 1の直近3成功世代、4世代目成功後の最古削除、失敗時保持、削除記録再適用、別鍵暗号化を実装し、定期破損検査とVPS外保存のB-07承認境界を実装する。

## 対象

- [x] 承認済み保持期間に従い世代削除する
- [x] 欠落Artifact／壊れたDB Dumpを検出する
- [x] VPS外保存前に宛先とデータ範囲承認を確認する
- [x] 1日1回の同一整合点Backupで直近3成功世代を保持し、4世代目の成功後に最古だけを削除する
- [x] Backup失敗時は最終成功世代を削除せず、古い世代を部分書換えしない
- [x] 削除済みArtifactを新世代へ含めず、削除記録を含む世代を復元時に先に再適用する
- [x] VPS外送信前に別鍵で暗号化し、復元は運用者が手動実行する

## 受け入れ条件

- [x] B-07 Revision 1で承認したAmazon S3 Standard東京（`ap-northeast-1`）以外の外部Backup先、契約先、配置地域、製品を追加・変更しない
- [x] B-07の宛先・Data範囲・費用・副作用の個別明示承認なしに外部保存を実行しない
- [x] 定期検査で破損を検出できる
- [x] B-04の成功世代保持、失敗時保持、削除記録再適用、別鍵暗号化を満たす

## 検証

- [x] 保持世代削除／破損否定Test
- [x] B-04の3成功世代、4世代目削除、失敗保持、部分書換え禁止、削除記録、手動復元のTest

## Coordinator受入記録（2026-09-08）

attempt-01のReport／Summaryと実差分を確認し、C0の公開型・Checksum・別鍵暗号化境界を再利用したC1の変更がWrite Scope内に限定されていることを照合した。日次実行、直近3成功世代保持、4世代目成功後の最古削除、失敗時保持、DB／Artifact破損検査、削除記録の復元前再適用、手動復元、B-07の宛先・Data範囲承認境界を確認した。Unit 8件、Mock Integration 2件、Source／Spikes typecheck、ESLint、`git diff --check`が成功し、外部S3／IAM／Credential／UploadはTicket対象外として実行していない。C1を受入し、TicketをDONEとした。

## B-07反映

外部BackupはAmazon S3 StandardのAsia Pacific (Tokyo)、Region code `ap-northeast-1`に限定する。保存料金、Request料金、Data transfer、復元時のRequestを月次確認し、S3 Bucketは公開しない。送信前にB-04の別鍵で暗号化し、S3 Versioning、Object Lock、追加Replication、Glacier、複数Backendは初期構成へ追加しない。

本Ticketで契約、Bucket作成、IAM・Credential発行、Backup Data Upload、削除、外部設定変更は行わない。Backup先を移行する場合は暗号化済み3成功世代を新規保存先へ移し、復元成功後だけ旧Bucketと旧契約を削除する。

## Start Gate（2026-09-08）

AWOP-10-03-C0、AWOP-09-08、AWOP-13-07はDONEであり、B-04／B-07 Revision 1の承認条件を確認済みである。C0の世代生成・Checksum・別鍵暗号化境界を前提に、C1は保持・検査・削除記録再適用の運用契約だけを追加する。

## Write Scope

- `src/control-server/backup/backup-retention.ts`（新規、日次実行契約、直近3成功世代保持、4世代目成功後の最古削除、失敗時保持、Checksumによる破損検査、削除記録の復元前再適用、B-07個別承認境界だけ）
- `tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts`
- `tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-03-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の`src/control-server/backup/backup-generation.ts`、既存Artifact／Audit／Restore実装、Prisma Schema／Migration、Package、共有tsconfig、既存Test、Ticket状態、README、`EXECUTION_ORDER.md`、外部S3／IAM／Credential／接続／Uploadは変更しない。C0の公開関数と型を再利用し、新規共有Pathや既存File変更が必要になった場合は実装を広げず、理由をpartial Reportで返す。外部Resource作成・削除、Data送信、実Keychain／KMS操作は行わず、Synthetic Fixture／Mockで検証する。
