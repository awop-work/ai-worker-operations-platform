# AWOP-09-02-C1: Command再送とResult stale guard

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 15.1
- 対応AC：AC-08、AC-13、AC-17、20.1
- 親チケット：AWOP-09-02
- 依存：AWOP-09-02-C0、AWOP-05-06

## 目的

未通知Commandを同じOperationとして再送し、Runnerの保存済みResultを再取得しながらstale Resultを状態適用から除外する。

## 対象

- [ ] 未通知Commandを再送する
- [ ] Runnerの保存済みResultを再取得する
- [ ] 同じID・同じ内容の再送を冪等化する
- [ ] 古いExecution、Session、復元世代のResultを拒否する

## 受け入れ条件

- [ ] 再送で副作用が増えない
- [ ] stale Resultを現在状態へ適用しない
- [ ] 異内容Operationを拒否しAuditへ残せる

## 検証

- [ ] 重複、逆順、遅延Result Integration Test
