# AWOP-05-06-C3: Journal crash障害試験

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6
- 対応AC：AC-08、20.1共通安全確認
- 親チケット：AWOP-05-06
- 依存：AWOP-05-06-C0、AWOP-05-06-C1、AWOP-05-06-C2

## 目的

Intent、Result、通知の各境界でprocess停止や書込失敗を再現し、再起動後も副作用を重複適用しないことを確認する。

## 対象

- [ ] Intent保存前後でprocessを停止する
- [ ] Result保存前後でprocessを停止する
- [ ] Result通知前後でprocessを停止する
- [ ] disk errorと部分書込みを再現する

## 対象外

- FinalizerによるGit実状態照合
- Server側Command outbox

## 受け入れ条件

- [ ] 再起動後にJournalから安全な再送可否を判定できる
- [ ] UNKNOWNの外部操作を無条件に再実行しない
- [ ] 障害試験で同じ副作用が二重適用されない

## 検証

- [ ] process crash障害試験
- [ ] disk error／部分書込み試験
