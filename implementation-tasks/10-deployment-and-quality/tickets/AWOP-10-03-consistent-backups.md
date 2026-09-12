# AWOP-10-03: DBとArtifactの整合Backup

- 状態：DONE
- 優先度：P0
- 見積もり：10人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1、18.3、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-17、20.1
- 依存：AWOP-09-08、AWOP-13-07、B-04 Revision 1、B-07

## 目的

DBとArtifactを、復元時に対応関係を確認できる同じBackup世代として、承認済みB-04 Revision 1の頻度、世代数、暗号化、削除記録条件で保存する。

## 対象

- [x] DB SnapshotとArtifact一覧を一つのBackup世代へ対応付ける
- [x] Checksum、取得時刻、対象Version、検証結果を保存する
- [x] 承認済み保持期間とRPOに従い世代を管理する
- [x] DBとArtifactを同じ整合点で1日1回Backupし、直近3回の成功世代を保持する
- [x] 4世代目の成功後に最古世代を削除し、失敗時は最終成功世代を保持して通知する
- [x] 削除済みArtifactを新世代へ含めず、削除記録をBackupへ含めて復元時に先に再適用する
- [x] BackupをVPS外へ送信する前に別鍵で暗号化する

## 対象外

- Backup先の契約
- B-07承認値を超える外部Backup先、契約先、配置地域、製品の追加・変更

## 受け入れ条件

- [x] DBだけまたはArtifactだけの不完全世代を復元候補にしない
- [x] BackupをVPS外へ置く前に、B-07の宛先・Region・料金条件とデータ範囲、費用、副作用の個別承認を得る
- [x] 定期検査で破損を検出できる
- [x] 直近3回の成功世代を保持し、4世代目の成功後だけ最古を削除する
- [x] Backup失敗時に既存の最終成功世代を削除せず、古い世代を部分書換えしない
- [x] 削除記録を含む世代をArtifact提供前に再適用し、復元を運用者が手動実行できる

## 検証

- [x] Backup作成とChecksum Test
- [x] 欠落Artifactと壊れたDB Dumpの否定Test
- [x] 保持世代削除のTest
- [x] B-04の同一整合点、日次、3成功世代、4世代目削除、失敗保持、削除記録再適用、別鍵暗号化のTest

## Coordinator受入記録（2026-09-08）

AWOP-10-03-C0／C1のReport・Summaryと実差分を確認し、親の対象・Acceptance Criteria・検証項目が子TicketのEvidenceで網羅されていることを照合した。C0の専用DB Migration適用とIntegration 5件、C0 Unit／Checksum／型検証に加え、C1のRetention／Integrity Unit 8件、Mock Integration 2件、Source／Spikes typecheck、ESLint、`git diff --check`成功を確認した。同一整合点のDB／Artifact世代、Checksum、直近3成功世代保持、4世代目後の最古削除、失敗時保持、破損検査、削除記録の復元前再適用、B-07承認付き別鍵暗号化を確認した。外部S3／IAM／Credential／Uploadは明示承認境界に従い実行していない。全子TicketがDONEで親Gateを満たしたため、親TicketをDONEとして受入する。

## PR #96レビュー追補（2026-09-08）

PR #96のレビュー指摘を要件10 §17.1／18.3、Decision B-04 Revision 1および実差分へ再照合した。Metadataだけで`SUCCEEDED`世代を成立させ、DB dump／Artifact bodyの復元可能なPayloadを持たない点は必須修正として、Capture境界 [AWOP-10-03-R1](./AWOP-10-03-R1-pr96-capture-boundary.md) とPayload／手動Restore [AWOP-10-03-R2](./AWOP-10-03-R2-pr96-recovery-payload.md) へ分離した。現main統合後のFresh DB契約不足は [AWOP-10-03-R3](./AWOP-10-03-R3-pr96-migration-table-gate.md) で補う。R1〜R3の受入と更新後PR CIが完了するまで親Ticketは`IN_PROGRESS`とする。外部S3／IAM／Credential／UploadはB-07の個別承認なしに実行しない。

再レビューコメント`5139578480`を要件本文とB-04／B-07へ再照合した結果、Repository入口でCapture provenanceを証明せずplain objectを成功世代として永続化できる点、および実PayloadにArtifact bodyを含めた後もmetadata-onlyの外部Data Scopeを承認している点は必須修正である。正式Follow-up [AWOP-10-03-R4](./AWOP-10-03-R4-pr96-capture-provenance-data-scope.md)へ分離し、R4の受入と更新後PR CIが完了するまで親Ticketは`IN_PROGRESS`とする。外部S3／IAM／Credential／Uploadは引き続きB-07の個別承認なしに実行しない。

再レビューコメント`5146231818`を要件§17.1／§18.3およびB-04 Revision 1へ再照合した結果、`LEGACY_SYNTHETIC`世代が`isBackupRestoreCandidate()`とRetentionの成功世代判定を通過し、実CAPTURED G1〜G3へ加えてG1を削除候補にできる点は必須修正である。正式Follow-up [AWOP-10-03-R5](./AWOP-10-03-R5-pr96-retention-captured-boundary.md)へ分離し、R5の受入と更新後PR CIが完了するまで親Ticketは`IN_PROGRESS`とする。R1〜R4で確定したCapture provenance、実bytes Payload、Fresh DB Gate、body-inclusive Data Scopeは変更しない。

## Coordinator追補受入（2026-09-09）

AWOP-10-03-R4のCapture module provenance境界、plain capture拒否、改ざん／再利用／scope不一致の否定Test、body-inclusive Data Scope、C0／C1 Integration 9/9、Unit 21、TypeScript／Lint、`npm run db:validate`、`git diff --check`を確認し、子Ticketを`DONE`として受入した。親Ticketは更新後PR #96 CIと親Acceptanceの確認が残るため`IN_PROGRESS`を維持する。

AWOP-10-03-R5の`CAPTURED`候補境界、synthetic世代除外、Retention削除防止回帰、C0／C1 Unit 22/22、Integration 4/4、TypeScript／Lint、`git diff --check`を確認し、子Ticketを`DONE`として受入した。R1〜R5、C0、C1のAcceptanceと親Ticketの全Acceptance Criteriaを突合した。

## Coordinator最終受入（2026-09-10）

PR #96の変更が`origin/main`のマージコミット`3bf7b064`へ取り込まれたことを確認した。DB／Artifactの同一整合点、実bytes Payload、Fresh DB Gate、Capture provenance、body-inclusive Data Scope、`CAPTURED`境界、Retention／Restoreの検証、および外部S3／IAM／Credential／Uploadを実行しない承認境界を確認した。親Gateを満たしたため、AWOP-10-03を`DONE`として受入する。

## 実装メモ

公開ベータで必要な一つのBackup方式に限定し、複数Backendの共通層を作らない。B-07 Revision 1で、外部Backup先はAmazon S3 StandardのAsia Pacific (Tokyo)、Region code `ap-northeast-1`と承認した。保存料金は最初の50 TBまで0.025 USD／GB-month、PUT・COPY・POST・LISTは1,000 requestあたり0.0047 USD、GETその他は10,000 requestあたり0.0037 USDとし、税、為替換算、Data transfer、復元時のRequestは月次確認する。

S3 Bucketは公開せず、BackupはVPS外送信前にB-04の別鍵で暗号化する。同じ整合点のDB、Artifact、Checksum、削除記録を一世代として扱い、直近3成功世代を保持し、4世代目成功後だけ最古を削除する。失敗時は最終成功世代を削除せず、S3 Versioning、Object Lock、追加Replication、Glacier、複数Backendは初期構成へ追加しない。契約、Bucket作成、IAM・Credential発行、Data Upload、外部設定変更は本Ticketで行わず、対象、送信Data、費用、副作用の明示承認後に行う。

Backup先移行では暗号化済みの3成功世代を新規保存先へ移し、復元成功後だけ旧Bucketと旧契約を削除する。Backup失敗時は既存の最終成功世代と旧環境を保持する。Password、API Key、支払情報、個人情報、SecretはRepository、Ticket、Log、Auditへ保存しない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-10-03-C0](./AWOP-10-03-C0-backup-generation-checksum.md) | 5 | 親の先行依存 | DONE |
| [AWOP-10-03-C1](./AWOP-10-03-C1-backup-retention-integrity.md) | 5 | C0、B-07 | DONE |

合計10人日。C0→C1の順で進め、外部保存は明示承認を必要とする。
