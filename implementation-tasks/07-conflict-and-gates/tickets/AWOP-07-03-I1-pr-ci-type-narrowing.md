# AWOP-07-03-I1: PR CI Test型絞り込み修正

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.5、10.7
- 対応AC：AC-04、AC-05、AC-15
- 親チケット：AWOP-07-03
- 依存：AWOP-07-03-C0、AWOP-07-03-C1、AWOP-07-03-C2

## Write Scope

- `tests/unit/awop-07-03-conflict-decision-application.test.ts`
- `tests/unit/awop-07-03-conflict-eligibility-contract.test.ts`
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-03-I1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

製品Source、Schema／Migration、C0〜C2 Ticket、親Ticket、Area README、`EXECUTION_ORDER.md`、設定、Package、既存Summaryは変更しない。PR #82の`typecheck:spikes`で検出された`ConflictDecisionApplicationResult`のunion型絞り込みだけを、実行時挙動を変えずにTest内で修正する。

## Group実行Context

- Canonical Group：`AWOP-07-03`
- Integration target：`main`
- Base SHA：`05414c8644871bacca3df16dcd7f15aaaa93b2b5`
- Group Branch：`coordination/awop-07-03-conflict-decision-recovery`
- Branch owner：Coordinator
- Group Worktree：本Group専用Worktree
- PR：`#82`

## 目的

PR CIと同じTest込みTypeScript targetで、C1／C2の否定系結果を型安全に検査できるようにする。

## 対象

- [x] C1 Testのrejected結果を`status`で絞り込んでから`code`と`requiresReevaluation`を検査する
- [x] C2 Testのstale結果を`status`で絞り込んでから`code`を検査する
- [x] Testの期待値と実行時挙動を変更しない

## 受け入れ条件

- [x] PR #82で検出されたTS2339 3件が解消する
- [x] C1／C2の対象Unit Testが成功する
- [x] 製品Sourceと公開Contractを変更しない

## 検証

- [x] `npm run typecheck:spikes`
- [x] C1／C2対象Unit Test
- [x] 対象Test ESLint
- [x] `git diff --check`

## Coordinator Review

2026-09-05にattempt 2のReport、Summary、実差分、Acceptance Criteriaを突合した。変更はC1／C2の対象Unit Testに`status !== "rejected"`の失敗分岐を追加しただけで、rejected専用の`code`と`requiresReevaluation`を型安全に検査する。製品Source、公開Contract、Test期待値、実行時挙動は変更していない。

Coordinator独立確認は`npm run typecheck:spikes`、C1／C2対象Unit Test 11件、対象Test ESLint、`git diff --check`がすべて成功した。PR #82で検出されたTS2339 3件は局所的に解消している。Repository全体回帰は修正後HeadのPR CIで確認する。
