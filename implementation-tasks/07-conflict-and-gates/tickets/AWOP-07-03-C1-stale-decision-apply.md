# AWOP-07-03-C1: Conflict Decision条件付き適用

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.5、10.7
- 対応AC：AC-04、AC-05、AC-15
- 親チケット：AWOP-07-03
- 依存：AWOP-07-03-C0

## Original Write Scope（既存成果、Review Follow-upでは予約しない）

- `src/control-server/conflict/conflict-decision-application.ts`（新規）
- `src/control-server/persistence/conflict-decision-application-repository.ts`（新規、必要な場合）
- `tests/unit/awop-07-03-conflict-decision-application.test.ts`（新規）
- `tests/integration/awop-07-03-conflict-decision-apply.test.ts`（新規）
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-03-C1/20260904T221554Z-worker-2.md`（本attemptのSummary）
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-03-C1/20260904T223702Z-worker-2.md`（attempt 2の訂正Summary）

C0のDecision Schema／Repository／Migration、既存`conflict-input.ts`・`conflict-snapshot.ts`、Queue／Claim／Reservationの更新処理、API、Human Gate、`package.json`、既存tsconfig、Ticket statusは変更しない。C0の保存済みDecisionとAWOP-07-02の`compareConflictSnapshots`／DB-backed Snapshot境界を再利用し、適用可否と再判定要求の契約に閉じる。実際のQueue投入、Task受領、再開の状態変更は後続領域が所有する。

## Group実行Context

- Canonical Group：`AWOP-07-03`
- Integration target：`main`
- Base SHA：`05414c8644871bacca3df16dcd7f15aaaa93b2b5`
- Group Branch：`coordination/awop-07-03-conflict-decision-recovery`
- Branch owner：Coordinator
- Group Worktree：本Group専用Worktree
- 実行方式：C0受入済み差分を保持し、C1受入後にC2へ進む

## 目的

Decision適用直前にTask、Map、Queue、Claim、Reservationを再確認し、stale DecisionをQueue・受領・再開へ適用しない。

## 対象

- [x] 適用直前の各Revisionを再確認する
- [x] stale Decisionを拒否して再判定要求へ変換する
- [x] NO_CONFLICTでも適用Phaseに応じたReservation条件を再確認する
- [x] CONFIRMED_CONFLICTを受領不可理由として返す

## 受け入れ条件

- [x] 古いDecisionをQueue投入、受領、再開へ適用しない
- [x] NO_CONFLICTで適用Phaseに応じたReservation確認を省略しない
- [x] 判定後更新を再判定へ戻せる

## 検証

- [x] stale Decisionと楽観排他のIntegration Test

## PR #82 Review訂正（2026-09-05）

初回Queue／受領前に自Task Reservationを必須とする循環と、Transaction外で結果だけ返す適用API／`applyConflictDecision` aliasの誤用可能性、適用時Restore Generation未確認を要件差分として確認した。Follow-up `AWOP-07-03-C1-R1`、`AWOP-07-03-C1-R2`の受入後に本Ticketの再受入を行う。

## Coordinator Review

2026-09-05にattempt 1〜4のReport、Summary、実差分、Acceptance Criteriaを突合した。Task、Map、Queue、Claim、ReservationのSnapshot差分をstaleとして拒否し、`NO_CONFLICT`はDBから再読込したReservationが同一revisionかつ`HELD`の場合だけ許可する。Transaction-bound境界は対象入力を`FOR UPDATE`してから再確認し、同一Transaction内の後続適用までReservation解放競合を待機させる。`CONFIRMED_CONFLICT`は明示的な受領不可理由として返し、Queue／Claim／Reservation／Taskの状態変更は行わない。

Coordinator独立確認は対象Unit Test 12件成功、専用`awop_test`のDB Integration Test 3件成功（skipなし）、`npx tsc -p tsconfig.json --noEmit --pretty false`、対象ESLint、`git diff --check`成功。attempt 2で上書きされたattempt 1 Summaryはattempt 4で分離修正し、attempt 2の訂正内容を新規Summaryへ残した。Repository全体回帰は親Group統合Snapshotで確認する。

### Review Follow-up受入（2026-09-05）

`AWOP-07-03-C1-R1`および`AWOP-07-03-C1-R2`のcompleted Report、Summary、実差分を再確認した。初回受領／再開のPhase別Reservation再確認、stale Decision拒否、同一Transaction内のRestore Generation fenceを確認し、古いDecisionをQueue投入・受領・再開へ適用しない条件を満たす。C1-R2のUnit 9/9、対象Typecheck／ESLint、`git diff --check`、Coordinator専用`awop_test` DB Integration 5/5（skip 0）をEvidenceとして突合したため、本Ticketを`DONE`とする。
