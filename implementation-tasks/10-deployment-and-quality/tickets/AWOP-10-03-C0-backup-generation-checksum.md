# AWOP-10-03-C0: DB・Artifact Backup世代とChecksum

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1、18.3
- 対応AC：AC-17、20.1
- 親チケット：AWOP-10-03
- 依存：AWOP-09-08、AWOP-13-07、B-07

## 目的

DB SnapshotとArtifact一覧を同じBackup世代へ対応付け、Checksum、時刻、Version、検証結果を保存する。

## 対象

- [ ] DB SnapshotとArtifact一覧を一世代へ対応付ける
- [ ] Checksum、取得時刻、対象Versionを保存する
- [ ] 不完全世代を復元候補から除外する

## 受け入れ条件

- [ ] DBだけ／Artifactだけの世代を復元候補にしない
- [ ] Backup世代から対象Versionを追跡できる
- [ ] 破損検出用Checksumを保持する

## 検証

- [ ] Backup生成／Checksum Test
