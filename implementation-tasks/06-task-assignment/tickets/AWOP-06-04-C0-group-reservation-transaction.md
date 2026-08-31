# AWOP-06-04-C0: 子Task担当と受領Transaction

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) 節9.2、9.3
- 対応AC：AC-06
- 親チケット：AWOP-06-04
- 依存：AWOP-06-02

## 目的

Task Groupを単一担当としてClaimせず、各子Taskの明示Assignee、Eligibility、Bindingを受領Transactionで確認する。

## 対象

- [ ] Groupは単一Assigneeを持たない境界を確認する
- [ ] 各子Taskの明示Assignee、Membership、Role／Permission、依存、競合を再判定する
- [ ] 各子TaskのRepository／Runner Bindingを確認する
- [ ] 子TaskごとにClaim、Lease、Reservation、Executionを作成する
- [ ] 一子Taskの失敗時にその子Taskの副作用をRollbackする

## 受け入れ条件

- [ ] 各子Taskに別のAssigneeを設定でき、同じAssigneeも設定できる
- [ ] 明示Assignee未設定、Viewer、または条件不成立の子Taskは受領できない
- [ ] Groupの単一Assigneeや暗黙の一括割当を作成しない
- [ ] 子Taskごとの受領結果と理由を独立して記録する

## 検証

- [ ] 全件予約とrollback DB Integration Test
