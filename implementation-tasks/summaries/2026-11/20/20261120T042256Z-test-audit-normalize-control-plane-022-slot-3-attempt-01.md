# test-audit-normalize-control-plane-022 実行Summary

- Task: test-audit-normalize-control-plane-022
- Worker: slot-3
- Attempt: 7297a204-393c-4048-896b-e65b837ab945
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T04:22:56.013Z

## 実行結果

Independent static reconciliation of original batch 022: 16 declaration sites generate 17 potential cases. Intrinsic classifications: A=16, B=1, C/D/E/F/U=0. Execution selection is separate: 10 potential cases have no DB-enabled selection in the inspected CI configuration; 7 are selected by the manually dispatched workflow DB gate. No test or CI execution was observed or inferred.

## 変更Path

- なし

## 検証

- Read-only inspection of target tests, original batch report, relevant requirement, transaction source, unit alternative, test discovery and CI configuration: Completed statically; no tests, external connections, changes, or CI-history queries. Counts are potential registrations, not observed executions.

## Findings

- 報告（未検証）: Basis: spec/implementation-tasks/summaries/2026-11/19/20261119T152419Z-test-audit-control-plane-batch-022-slot-1-attempt-01.md:12,24-45 records the original A16/B1 assessment. Independent inspection agrees, subject to the alternative-coverage limitations below. spec/requirements/06-task-assignment.md:31-43,61-63 requires explicit assignees, authoritative rechecks, single receipt, atomic resources, and per-child ownership.
- 報告（未検証）: 06-03: tests/integration/awop-06-03-same-task-concurrency.test.ts:668, one declaration/one potential case, A: same assignee races two distinct requests; one success and one rejection, exactly one of each receipt row, and task/queue state and versions are asserted at :678-699. Barrier is before transaction, so overlap inside the transaction is not guaranteed.
- 報告（未検証）: 06-03: tests/integration/awop-06-03-same-task-concurrency.test.ts:703, 1/1, A: different actor receives ASSIGNEE_MISMATCH and transaction ineligible; all receipt counts remain zero at :710-720. The child-group mismatch case at tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:947 exercises a different group entry point and projected-versus-durable assignee.
- 報告（未検証）: 06-03: tests/integration/awop-06-03-same-task-concurrency.test.ts:724, 1/1, A: stale old-assignee selection races current selection, and actual separate backend blocking is checked at :765-826; winner/loser identity, durable bindings, generation and versions are checked at :840-888. Not equivalent to :668, which uses the same assignee and does not establish DB lock waiting.
- 報告（未検証）: 06-03: tests/integration/awop-06-03-same-task-concurrency.test.ts:892, 1/1, A: same operation replays original result without extra rows; changed digest, execution ID and expected task version conflict, and persisted snapshot is checked at :899-965. The eligibility call-count assertion alone is implementation-sensitive but does not define the whole case.
- 報告（未検証）: 06-03: tests/integration/awop-06-03-same-task-concurrency.test.ts:1035-1038, one declaration/two potential cases: false => A, empty root preflight followed by first commit converges to same result; true => A, same race with changed digest rejects as replay conflict. Helper :969-1027 establishes the paused preflight, outcomes and one set of rows. Sequential replay at :892 does not exercise this race window.
- 報告（未検証）: 06-03: tests/integration/awop-06-03-same-task-concurrency.test.ts:1050, 1/1, A: synthetic response loss occurs after real transaction commit, then later task/queue versions and renewed lease persist while retry returns original committed result, :1060-1129. This is recovery with changed persisted state, not just sequential replay.
- 報告（未検証）: 06-03: tests/integration/awop-06-03-same-task-concurrency.test.ts:1133, 1/1, B: four iterations are within one registered test, not four registrations. Its transaction is a mock despite a DB fixture: P2034, P2010/40001 and P2010/40P01 yield version conflict after three attempts; P2010/23505 yields persistence after one, :1140-1165. tests/unit/awop-06-03-claim-reservation-faults.test.ts:454-485 covers the same four error shapes, results and counts through the same entry point; it adds other faults. No real SQLSTATE generation is tested in either.
- 報告（未検証）: 06-03: tests/integration/awop-06-03-same-task-concurrency.test.ts:1170, 1/1, A: same-assignee competition checks one complete set plus absence of every losing request's specified IDs, :1179-1196. :668 checks totals and winner state but does not directly check loser IDs, so it is not proven to detect the whole same fault. As at :668, barrier placement does not guarantee simultaneous transactions.
- 報告（未検証）: 06-03: tests/integration/awop-06-03-same-task-concurrency.test.ts:1200, 1/1, A: after opening the transaction but before its first snapshot-relevant callback read, assignment and role are changed; current assignment, mismatch plus permission-disabled reasons and zero rows are asserted, :1208-1255. This does not demonstrate a mutation while blocked on the receipt lock.
- 報告（未検証）: 06-04: tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:784, 1/1, A: two explicitly assigned children receive their own runner, linked claims/leases/reservations/executions and in-progress tasks, :791-887. A single-task receipt cannot establish correct cross-child binding.
- 報告（未検証）: 06-04: tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:894, 1/1, A: DB assignee null overrides an assigned eligibility callback; ASSIGNEE_REQUIRED, zero rows and unchanged task are asserted at :902-941.
- 報告（未検証）: 06-04: tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:947, 1/1, A: DB assignee differs from callback/requester; rejection reports current DB assignee and mismatch with zero rows, :954-979. This is distinct from null-assignee :894.
- 報告（未検証）: 06-04: tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:986, 1/1, A: duplicate command ID forces second child failure; first child persists, second is reported rolled back, and its task and queue remain unchanged, :993-1044. Source group transaction uses child receipt processing and savepoint isolation at src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:600-655,718-748.
- 報告（未検証）: 06-04: tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:1050, 1/1, A: one child has projected incomplete dependency, rejected with reason while valid sibling persists and blocked task stays READY, :1057-1097. The dependency itself is injected by the callback at :658-683, not read from real dependency rows.
- 報告（未検証）: 06-04: tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:1103, 1/1, A: root preflight observes absent, another child request commits, then ineligible reader retry returns original receipt with no duplication, :1117-1183. The group entry point and ineligible reader distinguish it from the single-task retry case. Relevant production branch: src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:452-479.
- 報告（未検証）: 06-04: tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:1190, 1/1, A: changed-payload retry produces group-level replay conflict and rolledBack result without replacing original outbox digest or adding rows, :1197-1247. The single-task case :892 does not establish group result mapping.
- 報告（未検証）: Selection: 06-03 has 9 declaration sites/10 potential cases; tsconfig.control-plane-tests.json:83 includes the file, regular compiled-test discovery uses scripts/quality/run-compiled-tests.ts:44-60,81-110, and .github/workflows/ci.yml:33-39 sets RUN_DATABASE_INTEGRATION=0. Each case skips without initialized Prisma, e.g. tests/integration/awop-06-03-same-task-concurrency.test.ts:27,653-660,668-672. No direct registration of this file was found in the inspected CI gate definitions. Thus 10 are not selected for DB-enabled execution in that configuration, not intrinsically D.
- 報告（未検証）: Selection: 06-04 has 7 declaration sites/7 potential cases; .github/actions/run-workflow-database-gates/action.yml:75-80 registers the compiled file, .github/workflows/ci.yml:158-167,183-195 selects that group on workflow_dispatch, and .github/actions/run-database-gate/action.yml:31-43 enables integration. The regular check excludes registered gate files via package.json:45,52 and scripts/quality/database-gate-test-paths.ts:4-9,109-123,141-153. It is not in the PR critical list at .github/workflows/ci.yml:68-105. Actual dispatch, execution, skip counts and success are unknown.
- 報告（未検証）: Classification is whole-case and evidence-bounded: A means an important fault is exercised and no whole-case equivalent was established in inspected alternatives, not proof that no duplicate exists anywhere. No F classification is proposed; compatibility, migration and dynamic-reference elimination were not undertaken.

## Follow-up

- なし
