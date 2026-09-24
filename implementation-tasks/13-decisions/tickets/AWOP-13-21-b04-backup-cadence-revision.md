# AWOP-13-21: B-04／B-07 Backup policy Revision 2

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（Decision改訂）
- 対応要件：`requirements/10-deployment-and-quality.md` 17.1・18.3、`requirements/12-acceptance-scenarios.md` AC-17、`requirements/13-decisions.md` B-04・B-07
- 対応AC：AC-17、Release Readiness
- 依存：B-04 Revision 1、B-07 Revision 1、AWOP-10-03

## 目的

Backupのデータ損失許容幅を最大12時間へ縮めながら、Revision 1と同程度の約48時間分の成功世代履歴を維持する。外部Backupは既存実装と整合するAmazon S3 Standard東京とApplication側AES-256-GCM暗号化を継続利用する。

## 承認済みRevision 2

2026-09-24T17:25:00Zに次を承認した。

- DBとArtifactを同じ整合点で**12時間ごと**にBackupする
- **RPOは最大12時間**とする
- **直近5回の成功世代**を保持する
- **6世代目の成功後**だけ最古の成功世代を削除する
- Backup失敗時は既存の最終成功世代を削除しない
- VPS外Backup先は**Amazon S3 Standard / Asia Pacific (Tokyo) / `ap-northeast-1`**を使う
- S3 BucketはBlock Public Accessの4設定を有効にし、SSE-S3、TLS、最小権限IAMを使用する
- VPS外送信前には既存のApplication側AES-256-GCM Backup暗号化を必須で使用する
- Artifact暗号化鍵とBackup暗号化鍵を分離する。Backup鍵はVPSの`/etc/awop/secrets/backup-encryption-key.json`から読み込み、`version`と32-byte鍵のBase64だけを保持する。Secret directory=`0700`、file=`0600`、同一key/versionのOffline recovery copyを別保管し、初期Releaseでは鍵ローテーションしない
- S3 Versioning、Object Lock、追加Replication、Glacier、複数Backend、SSE-KMSは初期Releaseへ追加しない
- Revision 1のArtifact容量、Artifact lifecycle、添付本体AES-256-GCM、削除記録再適用、手動Restoreは変更しない
- RTOは本Decisionでは決定しない

S3の保存料金、Request料金、Data transfer、復元時Request費用は契約直前と運用中にAWS公式Pricingで確認する。VPS、DomainのB-07 Revision 1条件は維持する。

## Decision Hash

- B-04 Revision 2: `sha256:49e2cf3940f88eaa588a238acf395baefabf152752242c73a399d7d0f3c73dd5`
- B-07 Revision 2: `sha256:b9271eafa9482bad640807f5a014ef646f3b5ff98a2fe40c1b64d7b3b003889d`

## 実装影響

現行Control PlaneはS3 Standard東京DestinationとAES-256-GCM Backup暗号化・復号を既に実装しているため、この境界は変更しない。現行の24時間周期・3成功世代保持だけがRevision 2と不一致である。[AWOP-10-03-R6](../../10-deployment-and-quality/tickets/AWOP-10-03-R6-b04-r2-backup-cadence-retention.md)で12時間／5成功世代へ追補し、親AWOP-10-03をR6受入まで`IN_PROGRESS`とする。

## 対象外

- RTOの決定
- Backup Providerの再選定
- S3 Resource作成、IAM Credential発行、Data Upload
- Backup AES-256-GCM暗号化・復号コードの削除または再設計
- Product Sourceの本Ticket内修正

## 受け入れ条件

- [x] B-04 Revision 2に12時間cadence、RPO最大12時間、5成功世代、6世代目成功後削除を記録した
- [x] Amazon S3 Standard東京、Block Public Access、SSE-S3、TLS、最小権限IAMをB-07 Revision 2へ反映した
- [x] 既存Application側AES-256-GCM Backup暗号化を継続必須とし、Backup鍵のProduction runtime sourceをVPS上の権限制限Secret fileへ固定した
- [x] 要件、Acceptance、Decision表、Traceability、容量試験Ticketへ同じ方針を反映した
- [x] 現行実装との差をAWOP-10-03-R6のCadence／Retentionだけへ限定した
- [x] RTOを推測で確定していない
