# AWOP-07-03-C2: Eligibility向けConflict契約試験

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.5、10.7
- 対応AC：AC-04、AC-05、AC-15
- 親チケット：AWOP-07-03
- 依存：AWOP-07-03-C0、AWOP-07-03-C1

## Write Scope

- `src/control-server/conflict/conflict-eligibility-contract.ts`（新規）
- `tests/unit/awop-07-03-conflict-eligibility-contract.test.ts`（新規）
- `tests/integration/awop-07-03-eligibility-contract.test.ts`（新規、DB境界が必要な場合）
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-03-C2/20260904T225156Z-worker-2.md`（本attemptのSummary）

C0のDecision Schema／Repository／Migration、C1の適用Predicate、領域06のEligibility本体、Assignee／Membership／Role／Permission／Runner条件、Queue／Claim／Reservation更新、API、Human Gate、`package.json`、既存tsconfig、Ticket statusは変更しない。C0の五種類のDecisionとC1の適用結果を受け取り、領域06がConflict Engineを再実装せずに合成できる副作用なし契約とContract Testに閉じる。

## Group実行Context

- Canonical Group：`AWOP-07-03`
- Integration target：`main`
- Base SHA：`05414c8644871bacca3df16dcd7f15aaaa93b2b5`
- Group Branch：`coordination/awop-07-03-conflict-decision-recovery`
- Branch owner：Coordinator
- Group Worktree：本Group専用Worktree
- 実行方式：C0・C1の受入済み差分を保持し、C2受入後に親Integration Gateへ進む

## 目的

領域06がConflict Engineを再実装せず、保存済みDecisionと適用Predicateを受領判定へ利用できる契約を固定する。

## 対象

- [x] 受領predicate向け結果Contractを定義する
- [x] 五種類のDecisionが受領可否・待機理由へ変換できることを試験する
- [x] 判定直後のMap、Queue、Reservation更新を再現する

## 受け入れ条件

- [x] 領域06が独自Conflict判定を持たずに利用できる
- [x] stale Decisionがeligibility trueにならない
- [x] CONFIRMED_CONFLICTを隠さず理由として返せる

## 検証

- [x] IP-06契約Test

## Coordinator Review

2026-09-05にattempt 1のReport、Summary、実差分、Acceptance Criteriaを突合した。C2はC1の`ConflictDecisionApplicationResult`だけを入力とする副作用なし写像であり、Conflict Engineを再実装しない。五種類のDecisionを`ELIGIBLE`／`WAITING`／`BLOCKED`へ変換し、Decision ID・version・Snapshot ID／hash・対象Node・理由・解除条件を領域06へ引き渡す。staleまたはReservation失効は必ず`RECHECK_REQUIRED`かつ`eligible: false`、`CONFIRMED_CONFLICT`は明示的な受領不可理由として保持する。

Coordinator独立確認は対象Unit Test 11件成功、`npx tsc -p tsconfig.json --noEmit --pretty false`、対象ESLint、`git diff --check`成功。DB境界を追加しない純粋Contractのため、C2固有のDB Integrationは不要と判断した。領域06のAssignee／権限／Runner条件と受領Transaction本体は先取りしていない。
