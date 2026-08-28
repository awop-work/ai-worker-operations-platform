# AWOP-04-05-D2: Implementation Worker契約結合・否定試験

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/04-workflow.md` 7.5、7.8、`requirements/03-request-contract.md` 6.4
- 対応AC：AC-02、AC-06
- 親チケット：AWOP-04-05
- 依存：AWOP-04-05-D0、AWOP-04-05-D1

## 目的

Claim、Lease、Worktree、Contract VersionとWorker入出力契約を結合し、範囲外・旧Executionを安全に拒否する。

## 対象

- [ ] Mock Runnerとの契約Test
- [ ] Claimなし、Worktree不一致、Contract外、旧Executionを拒否する
- [ ] Resultの差分識別情報が実行契約と一致することを確認する

## 受け入れ条件

- [ ] Worktree／承認範囲外変更を完了Resultにできない
- [ ] 旧Execution Resultを現在Taskへ適用しない
- [ ] 無効Claim／LeaseでWorkerを開始しない

## 検証

- [ ] Mock Runner Integration Test
- [ ] 否定系契約Test
