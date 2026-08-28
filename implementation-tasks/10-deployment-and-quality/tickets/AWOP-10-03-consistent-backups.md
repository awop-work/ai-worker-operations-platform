# AWOP-10-03: DBとArtifactの整合Backup

- 状態：TODO
- 優先度：P0
- 見積もり：10人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1、18.3
- 対応AC：AC-17、20.1
- 依存：AWOP-09-08、AWOP-13-07、B-07

## 目的

DBとArtifactを、復元時に対応関係を確認できる同じBackup世代として保存する。

## 対象

- [ ] DB SnapshotとArtifact一覧を一つのBackup世代へ対応付ける
- [ ] Checksum、取得時刻、対象Version、検証結果を保存する
- [ ] 承認済み保持期間とRPOに従い世代を管理する

## 対象外

- Backup先の契約
- 未承認の保持期間や暗号化方式の固定

## 受け入れ条件

- [ ] DBだけまたはArtifactだけの不完全世代を復元候補にしない
- [ ] BackupをVPS外へ置く前に宛先とデータ範囲の承認を得る
- [ ] 定期検査で破損を検出できる

## 検証

- [ ] Backup作成とChecksum Test
- [ ] 欠落Artifactと壊れたDB Dumpの否定Test
- [ ] 保持世代削除のTest

## 実装メモ

公開ベータで必要な一つのBackup方式に限定し、複数Backendの共通層を作らない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-10-03-C0](./AWOP-10-03-C0-backup-generation-checksum.md) | 5 | 親の先行依存 | TODO |
| [AWOP-10-03-C1](./AWOP-10-03-C1-backup-retention-integrity.md) | 5 | C0、B-07 | TODO |

合計10人日。C0→C1の順で進め、外部保存は明示承認を必要とする。
