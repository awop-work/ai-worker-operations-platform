# AWOP-09-02-C2: Git結果通知喪失とReconcile

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 15.1
- 対応AC：AC-08、AC-13、AC-17、20.1
- 親チケット：AWOP-09-02
- 依存：AWOP-09-02-C0、AWOP-09-02-C1

## 目的

Git外部操作の結果通知が失われた場合、同じ操作を無条件に再送せず実状態照合へ切り替える。

## 対象

- [ ] Git操作を一般Command再送から区別する
- [ ] 結果通知喪失時にReconcile対象へ移す
- [ ] 観測結果をOperationへ関連付ける

## 受け入れ条件

- [ ] Git通知喪失時に外部操作を無条件再実行しない
- [ ] 実状態確認前に成功／失敗を確定しない
- [ ] Reconcile結果を元Operationへ結び付けられる

## 検証

- [ ] Git結果通知喪失Reconcile Test
