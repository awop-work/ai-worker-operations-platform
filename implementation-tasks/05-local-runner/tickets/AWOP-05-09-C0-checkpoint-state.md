# AWOP-05-09-C0: Checkpoint Schemaとatomic保存

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6
- 対応AC：AC-07、AC-08、AC-17、AC-18
- 親チケット：AWOP-05-09
- 依存：AWOP-05-05、AWOP-05-06

## 目的

Task再開に必要なCheckpointをversion・checksum付きでatomicに保存し、破損を検出できるようにする。

## 対象

- [ ] Task、Execution、内部工程、Contract、Evidence、Git状態、Command、次作業を保存する
- [ ] Checkpoint versionとchecksumを定義する
- [ ] atomic更新と破損検出を実装する

## 対象外

- Lease watchdogとprocess停止
- 再接続時の照合

## 受け入れ条件

- [ ] 部分書込みCheckpointを有効として読まない
- [ ] 再開に必要なIdentityとGit状態を一つのCheckpointから取得できる
- [ ] checksum不一致をWAITING候補として識別できる

## 検証

- [ ] Checkpoint Schema、checksum、atomic更新のUnit Test
