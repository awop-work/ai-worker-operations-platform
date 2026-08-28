# AWOP-07-10-C0: 子Task Proposalと作成

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節11.2
- 対応AC：AC-06、AC-11、AC-22
- 親チケット：AWOP-07-10
- 依存：AWOP-07-06、IP-03のTask Contract、IP-04のSupervisor

## 目的

Workerの追加責務要求をSupervisor経由の子Task Proposalへ変換し、Contract内だけ子Taskを作成する。

## 対象

- [ ] WorkerからSupervisorへの子Task Proposalを定義する
- [ ] 責務、Repository、Worktree、Capability、依存を分離する
- [ ] Contract内の子Taskを作成する
- [ ] Contract外範囲をRequester再承認へ送る

## 受け入れ条件

- [ ] WorkerにTask作成権限を与えない
- [ ] Contract外子Taskを再承認前に実行可能にしない
- [ ] 同一Repositoryの小変更を理由なく細分化しない

## 検証

- [ ] Proposal／Contract包含Unit Test
