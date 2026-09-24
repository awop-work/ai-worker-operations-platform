# AWOP-10-03-R6: B-04 Revision 2 Backup cadence・Retention追補

- 状態：READY
- 優先度：P0
- 見積もり：1人日（Decision改訂追補。親Ticketの標準工数へ二重計上しない）
- 種別：Decision改訂Follow-up
- 対応要件：[10 DeploymentとQuality](../../../requirements/10-deployment-and-quality.md) §17.1、§18.3、[13 Decisions](../../../requirements/13-decisions.md) B-04 Revision 2、B-07 Revision 2
- 対応AC：AWOP-10-03のAC-17、20.1共通安全確認
- 親チケット：AWOP-10-03
- 依存：AWOP-10-03-C0、AWOP-10-03-C1、AWOP-10-03-R1〜R5、AWOP-13-21、B-04 Revision 2、B-07 Revision 2

## 目的

B-04 Revision 2で改訂したBackup cadenceとRetentionを現行Control Planeへ反映し、DB／Artifactを同じ整合点で12時間ごとにBackupし、RPO最大12時間、直近5成功世代保持、6世代目成功後だけ最古を削除する。

既存のAmazon S3 Standard東京（`ap-northeast-1`）Destination、外部Write承認境界、Application側AES-256-GCM Backup暗号化・復号、Artifact鍵との別鍵検査はそのまま維持する。

## 現行差分

現行`src/control-server/backup/backup-retention.ts`は次のRevision 1値を持つ。

- `BACKUP_RETENTION_SUCCESS_GENERATION_COUNT = 3`
- `BACKUP_DAILY_INTERVAL_MS = 24 * 60 * 60 * 1000`

Revision 2では12時間／5成功世代へ変更する。既存のCAPTURED Restore Candidate、Checksum、削除記録再適用、失敗時の最終成功世代保持、S3 Destination、外部送信前AES-256-GCM暗号化、手動Restore／Restore Generation境界は変更しない。

## Write Scope

- `src/control-server/backup/backup-retention.ts`
- `tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts`
- `tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts`
- `implementation-tasks/summaries/AWOP-10-03-R6/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Cadence固有のinternal identifierが誤解を生む場合は、上記Write Scope内のlive call siteに限り12時間周期を表す中立名へ変更してよい。不要な互換Aliasや新しいScheduler Frameworkは追加しない。

## 対象

- [ ] Backup due判定を24時間から12時間へ変更する
- [ ] 保持する成功世代数を3から5へ変更する
- [ ] 5成功世代までは削除候補を作らず、6世代目の実CAPTURED成功後だけ最古の1世代を削除候補にする
- [ ] Backup失敗時は既存の最終成功世代を削除しない
- [ ] 12時間未満では再実行せず、12時間到達時に実行可能になることを確認する
- [ ] RPO最大12時間のRelease Evidenceに利用できるcadence情報を保持する
- [ ] 既存のAmazon S3 Standard東京DestinationとApplication側AES-256-GCM Backup暗号化境界を変更しない
- [ ] 実S3 Uploadの後続実装がBackup鍵を`/etc/awop/secrets/backup-encryption-key.json`から取得する契約を維持し、鍵内容をRepository／DB／Backup／Log／Auditへ保存しない

## 対象外

- Backup Destination、S3 Adapter、S3 Bucket／IAM／Credential／外部Upload、およびSecret file読込のproduction wiring（実S3 Upload Ticketへ委譲）
- Backup AES-256-GCM暗号化・復号、鍵管理、Artifact暗号化方式の再設計
- Backup内容、Checksum、CAPTURED provenance、Restore順序、Restore Generationの再設計
- RTOの決定
- 新しいCron／Queue／Scheduler基盤

## 受け入れ条件

- [ ] 直前成功または試行時刻から12時間未満ではBackupをdueと判定しない
- [ ] 12時間以上でBackupをdueと判定する
- [ ] 実CAPTURED成功世代G1〜G5はすべて保持される
- [ ] G6成功後だけG1を削除候補にし、G2〜G6を保持する
- [ ] G6失敗時はG1〜G5を保持し、削除を行わない
- [ ] synthetic／不完全世代を成功世代へ数えないR5境界を維持する
- [ ] 既存のS3 Destination、外部Write承認、AES-256-GCM Backup暗号化・復号、別鍵検査を弱めない
- [ ] Backup鍵Secret fileが欠落・読取不能・形式不正の場合に未暗号化Uploadへfallbackしない契約が要件と矛盾しない
- [ ] 既存の削除記録再適用、Checksum、手動Restore、Secret非記録境界を弱めない

## 検証

- [ ] Unit：12時間未満／ちょうど12時間／12時間超のcadence
- [ ] Unit：G1〜G5保持、G6成功後G1削除、G6失敗時保持
- [ ] Integration：CAPTURED世代だけで5成功世代Retentionと6世代目削除
- [ ] 既存S3 Destination／AES-256-GCM Backup暗号化回帰が継続成功する
- [ ] TypeScript、対象ESLint
- [ ] `git diff --check`

## 実装メモ

RPOはBackup cadenceから導く最大12時間であり、RTOとは別である。RTOは本Ticketで推測・決定しない。
