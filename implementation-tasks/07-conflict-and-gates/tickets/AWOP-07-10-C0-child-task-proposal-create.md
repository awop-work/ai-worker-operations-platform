# AWOP-07-10-C0: 子Task Proposalと作成

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節11.2
- 対応AC：AC-06、AC-11、AC-22
- 親チケット：AWOP-07-10
- 依存：AWOP-07-06、IP-03のTask Contract、IP-04のSupervisor

## Write Scope

- `src/control-server/workflow/child-task-proposal.ts`（新規。既存のSupervisor／Task Contract／Implementation Worker ResultのProposalを再利用し、責務、Repository、Worktree、明示Assignee、依存、Contract内外を検証して子Task作成の判定を返す副作用なし境界だけ）
- `tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts`
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-10-C0/`（本Ticket用に新規作成するSummaryだけ）

Workerからの直接Task作成、実Task／親Taskの永続化、Task Group受領、親Taskの再計画・WAITING、Requester再承認、Schema／Migration、既存Supervisor／Task Contract／Worker Resultの再実装、API、UI、無関係な既存Test、`package.json`、共有tsconfig、他Ticket、Ticket status、README、EXECUTION_ORDER、mainは変更しない。Contract外Proposalは実行可能にせず、後続C1へ渡す判定だけを所有する。

## 目的

Workerの追加責務要求をSupervisor経由の子Task Proposalへ変換し、Contract内だけ子Taskを作成可能な候補として返す。

## 対象

- [x] WorkerからSupervisorへの子Task Proposalを定義する
- [x] 責務、Repository、Worktree、明示Assignee、依存を分離する
- [x] Contract内の子Task作成候補・実行可否判定を返す
- [x] Contract外範囲をRequester再承認へ送る

## 受け入れ条件

- [x] WorkerにTask作成権限を与えない
- [x] Contract外子Taskを再承認前に実行可能にしない
- [x] 同一Repositoryの小変更を理由なく細分化しない

## 検証

- [x] Proposal／Contract包含Unit Test

## Coordinator受入記録（2026-09-16）

- Worker-2 attempt-01のReportを確認し、`_collect AWOP-07-10-C0`を実行した。実装差分は`src/control-server/workflow/child-task-proposal.ts`と`tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts`の2ファイルに限定され、Task／Task Group／Queue／Gate／Persistence／Schema／API／UIの副作用は追加されていない。
- Coordinator検証：専用Unit Test 4/4、対象ESLint、`git diff --check`が成功した。責務、Repository、Worktree、明示Assignee、依存を検証し、Contract内は`CREATE_CHILD_TASK`の実行可能候補、Contract外はRequester再承認かつ非実行可能として返すこと、Workerの直接作成Actionを拒否することを確認した。
- `npm run typecheck:control-plane-tests`は既存の`src/control-server/conflict/conflict-review-trigger.ts:101`のTS2554だけで失敗する。C0の変更Path外であり、本Ticket固有の失敗とは扱わない。全体回帰Testは追加・実行していない。
- C0は実Task永続化ではなく、後続の親Workflowへ渡す子Task作成候補・実行可否判定の境界として受入可能とする。
