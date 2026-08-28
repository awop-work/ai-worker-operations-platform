# AWOP-07-12-C2: Remote stale・通知喪失障害試験

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節12.5
- 対応AC：AC-18
- 親チケット：AWOP-07-12
- 依存：AWOP-07-12-C0、AWOP-07-12-C1

## 目的

通知喪失、Remote更新、後発Merge、認証失効、Runner恒久喪失を再現し、stale ResultでCancel状態を進めない。

## 対象

- [ ] stale／逆順／重複Resultを試験する
- [ ] 結果通知喪失時にRemote実状態を確認する
- [ ] Cancel後のlate Push／PR／Mergeを検出する
- [ ] Runner恒久喪失時の中央終端を実装する

## 受け入れ条件

- [ ] 通知喪失時に同じRemote操作を無条件再実行しない
- [ ] stale Resultで状態を進めない
- [ ] Runnerが戻らなくてもQueueを無期限待機させない

## 検証

- [ ] Remote障害注入Test
