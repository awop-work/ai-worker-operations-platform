# AWOP-04-05-D0: Implementation Worker Command Contract

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/04-workflow.md` 7.5、7.8、`requirements/03-request-contract.md` 6.4
- 対応AC：AC-02、AC-06
- 親チケット：AWOP-04-05
- 依存：AWOP-04-02、AWOP-03-06、領域05 Runner契約、領域06 Claim契約

## 目的

Implementation Worker CommandへTask、Execution、Assignee、Runner、Worktree、Contract Versionと許可範囲を固定する。

## 対象

- [ ] Task、Execution、Assignee、Runner、Worktree参照を固定する
- [ ] Task Contract Version、Task Plan、必要Validationを含める
- [ ] Work Area、書込対象、禁止領域を明示する

## 受け入れ条件

- [ ] Claim／Lease有効ExecutionだけがCommandを受け取る
- [ ] Task用Worktreeと承認範囲を追跡できる
- [ ] Agent Frameworkを追加せず型で実行許可を表す

## 検証

- [ ] Command Schema Unit Test
