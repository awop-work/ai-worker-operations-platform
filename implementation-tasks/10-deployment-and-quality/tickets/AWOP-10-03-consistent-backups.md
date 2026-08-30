# AWOP-10-03: DBとArtifactの整合Backup

- 状態：TODO
- 優先度：P0
- 見積もり：10人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1、18.3、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-17、20.1
- 依存：AWOP-09-08、AWOP-13-07、B-04 Revision 1、B-07

## 目的

DBとArtifactを、復元時に対応関係を確認できる同じBackup世代として、承認済みB-04 Revision 1の頻度、世代数、暗号化、削除記録条件で保存する。

## 対象

- [ ] DB SnapshotとArtifact一覧を一つのBackup世代へ対応付ける
- [ ] Checksum、取得時刻、対象Version、検証結果を保存する
- [ ] 承認済み保持期間とRPOに従い世代を管理する
- [ ] DBとArtifactを同じ整合点で1日1回Backupし、直近3回の成功世代を保持する
- [ ] 4世代目の成功後に最古世代を削除し、失敗時は最終成功世代を保持して通知する
- [ ] 削除済みArtifactを新世代へ含めず、削除記録をBackupへ含めて復元時に先に再適用する
- [ ] BackupをVPS外へ送信する前に別鍵で暗号化する

## 対象外

- Backup先の契約
- B-07で未承認の外部Backup先、契約先、配置地域、製品の固定

## 受け入れ条件

- [ ] DBだけまたはArtifactだけの不完全世代を復元候補にしない
- [ ] BackupをVPS外へ置く前に宛先とデータ範囲の承認を得る
- [ ] 定期検査で破損を検出できる
- [ ] 直近3回の成功世代を保持し、4世代目の成功後だけ最古を削除する
- [ ] Backup失敗時に既存の最終成功世代を削除せず、古い世代を部分書換えしない
- [ ] 削除記録を含む世代をArtifact提供前に再適用し、復元を運用者が手動実行できる

## 検証

- [ ] Backup作成とChecksum Test
- [ ] 欠落Artifactと壊れたDB Dumpの否定Test
- [ ] 保持世代削除のTest
- [ ] B-04の同一整合点、日次、3成功世代、4世代目削除、失敗保持、削除記録再適用、別鍵暗号化のTest

## 実装メモ

公開ベータで必要な一つのBackup方式に限定し、複数Backendの共通層を作らない。B-07で外部Backup先、契約先、配置地域、製品を別途承認する。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-10-03-C0](./AWOP-10-03-C0-backup-generation-checksum.md) | 5 | 親の先行依存 | TODO |
| [AWOP-10-03-C1](./AWOP-10-03-C1-backup-retention-integrity.md) | 5 | C0、B-07 | TODO |

合計10人日。C0→C1の順で進め、外部保存は明示承認を必要とする。
