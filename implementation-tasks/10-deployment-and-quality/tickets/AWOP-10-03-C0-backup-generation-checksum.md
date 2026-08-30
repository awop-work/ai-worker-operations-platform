# AWOP-10-03-C0: DB・Artifact Backup世代とChecksum

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1、18.3、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-17、20.1
- 親チケット：AWOP-10-03
- 依存：AWOP-09-08、AWOP-13-07、B-04 Revision 1、B-07

## 目的

DB SnapshotとArtifact一覧を同じ整合点のBackup世代へ対応付け、B-04の1日1回、直近3成功世代、削除記録、別鍵暗号化条件とともにChecksum、時刻、Version、検証結果を保存する。

## 対象

- [ ] DB SnapshotとArtifact一覧を一世代へ対応付ける
- [ ] Checksum、取得時刻、対象Versionを保存する
- [ ] 不完全世代を復元候補から除外する
- [ ] 削除済みArtifactを新世代へ含めず、削除記録を同じ世代へ含める
- [ ] VPS外送信前にBackupを別鍵で暗号化する

## 受け入れ条件

- [ ] DBだけ／Artifactだけの世代を復元候補にしない
- [ ] Backup世代から対象Versionを追跡できる
- [ ] 破損検出用Checksumを保持する
- [ ] 同じ整合点のDB／Artifact世代だけを成功世代として確定し、削除記録を復元候補へ引き継ぐ

## 検証

- [ ] Backup生成／Checksum Test
- [ ] B-04の日次、同一整合点、削除済みArtifact除外、削除記録、別鍵暗号化のTest
