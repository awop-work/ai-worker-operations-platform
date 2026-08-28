# AWOP-06-04-C0: Task Group全件予約Transaction

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) 節9.2、9.3
- 対応AC：AC-06
- 親チケット：AWOP-06-04
- 依存：AWOP-06-02

## 目的

Task Group全子TaskのEligibility、Capability、Bindingを同一Transactionで再確認し、同一Assigneeへ全件予約する。

## 対象

- [ ] Groupと全子TaskのEligibility再判定
- [ ] 一体変更CapabilityとRepository Binding確認
- [ ] 全子TaskのAssignee予約
- [ ] 先頭TaskのClaim、Lease、Reservation、Execution作成
- [ ] 一子Task失敗時の全件rollback

## 受け入れ条件

- [ ] 全子Taskを同じAssigneeへ予約できる場合だけ成功する
- [ ] 一子Taskでも条件不成立なら全件失敗する
- [ ] 子Taskごとの独立Transactionを順番に実行しない

## 検証

- [ ] 全件予約とrollback DB Integration Test
