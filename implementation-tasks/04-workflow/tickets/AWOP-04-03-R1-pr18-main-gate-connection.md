# AWOP-04-03-R1: PR #18 main Run Controller接続修正

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up（main接続／重複除去）
- 対応要件：`requirements/04-workflow.md` §7.3、§7.8、`requirements/13-decisions.md` A-20
- 対応AC：AWOP-04-03のAC-16、AC-19、AWOP-04-03-D2の受け入れ条件
- 親チケット：AWOP-04-03
- 対象Ticket：AWOP-04-03-D2
- 対象PR：[Control Plane #18](https://github.com/awop-work/awop-control-plane/pull/18)
- 対象Head Branch：`codex/awop-04-03-parent-pr`
- 依存：AWOP-04-02、AWOP-04-03-D2

## 修正判断

PR #18のAWOP-04-03 Supervisor／typed proposal機能は必要であり、削除対象ではない。一方、現行Headは閉じたAWOP-04-02重複PRの`run-controller/worker-launch`をimportし、mainの正本である`workflow/worker-launch-gate.ts`へ接続していない。AWOP-04-02はPR #14でmainへ統合済みのため、#18をmainへ載せるにはD2の接続先修正と、閉じた#16由来の重複差分の除去が必要である。

完了済みのAWOP-04-03-D2の受け入れ範囲を黙って書き換えず、同じD2接続不備を正式Follow-upとして扱う。AWOP-04-03のD0／D1／D2の機能・ACは維持し、AWOP-04-02のGateを再実装しない。

## 目的

AWOP-04-03のWorker Task Proposalを、すでにmainへ統合されたAWOP-04-02のRun Controller Gateへ接続し、PR #18をmain基準で検証可能な最小差分へ修正する。

## Write Scope

- `src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-contract.ts`
- `src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-integration.ts`
- `tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts`
- `tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts`
- `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-03-R1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

既存mainの`src/control-server/workflow/worker-launch-gate.ts`を唯一のWorker Proposal Gateとして利用し、`src/control-server/run-controller/`、`src/control-server/persistence/execution/`、AWOP-04-02の既存TestをこのFollow-upで追加・再実装しない。D0／D1のSchema・Routing Validation、既存mainのGate本体、DB Schema／Migration、API、UI、Ticket状態、既存Summaryは変更しない。

## 対象

- [x] D2のWorker Task Proposalがmainの`workflow/worker-launch-gate.ts`の型・評価関数・拒否コードへ接続する
- [x] D2 Unit／Integration TestがmainのGate経路をimportし、直接Worker起動拒否・重複・stale拒否の契約を維持する
- [x] #18の最終差分がmainに既に存在するAWOP-04-02のSource／Testを重複して含まないことをCoordinatorが確認できる状態にする

## 受け入れ条件

- [x] AWOP-04-03のSupervisor proposal機能（D0／D1／D2）は保持され、mainのAWOP-04-02 Gateへ接続される
- [x] Workerからの追加要求は既存main Gateを通り、直接Execution／Worker起動を許可しない
- [x] #18を`main`基準で評価したとき、閉じた#16由来の`run-controller`／`persistence/execution`重複差分が残らない
- [x] main基準の変更後HeadでD2対象Test、TypeScript検査、対象Lint、`git diff --check`が成功する
- [x] PR #18の最終Head、base、CI結果をCoordinatorが確認できる

## 検証

- [x] D2 Unit Test
- [x] D2 Integration Test（既存の局所DB／環境条件に従う）
- [x] 変更対象Typecheck、ESLint
- [x] `git diff --check`
- [x] PR #18のmain基準CI（Coordinator確認）

## Coordinator受入Evidence

- Worker-1 Attempt 1のcompleted Reportで、D2の4ファイルだけをmainの`workflow/worker-launch-gate.ts`へ接続し、main-based TypeScript、対象ESLint、D2 Unit／Integration 6件、`git diff --check`が成功したことを確認した。
- 元の#18 Head Branch `codex/awop-04-03-parent-pr`へ接続修正Commit `acddf56`をforceなしで反映し、閉じた#16由来の重複AWOP-04-02 Commitを`d111734`でrevertした。さらにmain `f81efc2`を`361ee2b`へmergeしてcanonical AWOP-04-02 Source／TestをHeadへ保持した。
- #18の最終baseは`main`（`f81efc2`）、Headは`361ee2b`、差分はAWOP-04-03のSource／Testだけで、`run-controller`／`persistence/execution`／AWOP-04-02重複差分がない。PR CI run `34733402444`のControl Plane CIは成功、Merge状態は`CLEAN`である。

## Coordinator統合操作

WorkerのSource修正後、Coordinatorは元の#18 Head Branchへ変更を反映し、baseを`main`へ戻してからCIを再確認する。閉じた#16の重複CommitをPR差分から除去する際はforce pushせず、AWOP-04-03の変更を保持する。MergeはこのFollow-upの受入範囲に含めない。
