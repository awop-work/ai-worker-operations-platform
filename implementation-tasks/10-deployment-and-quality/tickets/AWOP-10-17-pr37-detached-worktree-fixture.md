# AWOP-10-17: PR #37のdetached worktree fixture修正

- 状態：DONE
- 優先度：P1
- 見積もり：0.25人日
- 対応要件：なし（Agent Runtime Test修正）
- 対応AC：なし
- 依存：なし

## 目的

GitHub Actionsのdetached HEAD環境でも、missing Ticket検証テストが本来の検証箇所まで到達するよう、テストfixtureのbranch値を修正する。

## Write Scope

- `tests/unit/agent-coordination.test.ts`のcurrent-worktree missing Ticket fixture
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-17`

Production Source、package.json、Workflow、他のテストは変更しない。

## 対象

- [ ] detached HEADでは`(detached)`を使うfixtureにしてbranch validationを通過させる
- [ ] 通常branchでもcurrent worktreeのmissing Ticket検証を維持する

## 受け入れ条件

- [ ] `startup validation still rejects a missing Ticket for the current worktree`がdetached HEADでmissing Ticketのエラーを検証する
- [ ] PR #37のUnit Test失敗原因である`execution_target.branch is invalid`が解消される
- [ ] 変更がWrite Scope内に限定される

## 検証

- `npm test`
- 対象Agent Coordination Test
- `git diff --check`

## Coordinator実行記録

- Group：AWOP-10-17
- Integration target：`main`
- Group Branch：`codex/w5-awop-05-02`（所有者：Coordinator）
- Child Task：AWOP-10-17、担当WorkerはDispatch時に決定
