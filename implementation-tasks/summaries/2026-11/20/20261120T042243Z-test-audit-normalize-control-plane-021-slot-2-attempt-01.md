# test-audit-normalize-control-plane-021 実行Summary

- Task: test-audit-normalize-control-plane-021
- Worker: slot-2
- Attempt: 07bbc2d6-d88f-446c-ad88-5d5a393fbcfb
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T04:22:43.465Z

## 実行結果

Read-only reconciliation of original batch 021: 10 declarations produce 11 potential Node test cases. Intrinsic classification: A=8, U=3, B/C/D/E/F=0. Separately, all 11 are statically selected by the ordinary CI test discovery but their DB bodies skip under its configured environment; neither target is listed in the inspected dedicated database gates. These are static conclusions, not observed executions or CI success. Original report: spec/implementation-tasks/summaries/2026-11/19/20261119T152240Z-test-audit-control-plane-batch-021-slot-1-attempt-01.md.

## 変更Path

- なし

## 検証

- Static source, original report, requirements and CI configuration inspection: Completed; no tests, repository modifications or external connections. Execution and CI outcomes were not observed.

## Findings

- 報告（未検証）: Counting: control-plane/tests/integration/awop-06-02-claim-reservation-transaction.test.ts has 8 declarations producing 9 cases; its line 340 loop registers two. control-plane/tests/integration/awop-06-03-overlap-fault-concurrency.test.ts has 2 declarations producing 2 cases. The three kind pairs at 06-02:470 are sequential iterations inside one case, not three registered cases; an earlier failure prevents later iterations.
- 報告（未検証）: 06-02:296, declaration 1, potential 1 — U. Queries three index names and checks the range definition contains reservation_kind and WRITE, but does not test runner binding or actual constraint behavior. 06-02:445 checks duplicate active Claim behavior, not all three indexes or their definitions; no whole-case alternative was established. The value of the index-name/definition inspection remains unresolved.
- 報告（未検証）: 06-02:309, declaration 1, potential 1 — A. Checks returned receipt IDs and versions, five persisted receipt counts, Task/Queue state transitions, and Claim/Lease/Reservation/Execution state and Runner/session binding. Transaction implementation at control-plane/src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:539-684 writes these records; a unit double does not establish their real-DB atomic composition.
- 報告（未検証）: 06-02:340, declaration 1, potential 2 — A/A. Both hold the Project lock during reapproval, observe the receipt waiting and check no receipt rows or workflow changes. caller-owned=false expects INELIGIBLE; caller-owned=true expects a propagated transaction conflict. These are different transaction ownership/error boundaries, consistent with transaction retry behavior at control-plane/src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:703-715.
- 報告（未検証）: 06-02:409, declaration 1, potential 1 — A. A duplicate execution ID causes a late failure caught inside an outer transaction; SELECT remains possible and all five receipt counts and Task/Queue state remain unchanged. This tests rollback even when the caller catches the error, unlike the root-owned failure cases.
- 報告（未検証）: 06-02:434, declaration 1, potential 1 — A. A stale expected Task version must yield VERSION_CONFLICT with no receipts and unchanged Task/Queue; the version-qualified mutation is at control-plane/src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:550-573.
- 報告（未検証）: 06-02:445, declaration 1, potential 1 — A. A pre-existing ACTIVE Claim causes reservation conflict, preserves the existing Claim, and leaves all other receipt counts and Task/Queue unchanged. This exercises a real database uniqueness failure, distinct from the stale-version test.
- 報告（未検証）: 06-02:457, declaration 1, potential 1 — U. Overlapping READ/READ succeeds and persists both reservations and the new receipt. control-plane/tests/unit/awop-06-02-C1-command-outbox-transaction.test.ts:218-243 tests the same kind pair with fake delegates, but does not establish the same database persistence or constraints; B/E is not established.
- 報告（未検証）: 06-02:470, declaration 1, potential 1 — U. READ/WRITE, WRITE/READ, and WRITE/WRITE each must reject and preserve existing rows and unchanged Task/Queue. control-plane/tests/unit/awop-06-02-C1-command-outbox-transaction.test.ts:218-249 covers those pairs with fake delegates but not actual rollback and persisted state. A same-boundary whole-case replacement or adequate cheaper substitute was not established.
- 報告（未検証）: 06-03:285, declaration 1, potential 1 — A. Two different Tasks compete for an overlapping WRITE; exactly one succeeds, one receives an allowed conflict/version/ineligible error, and each of five receipt types has one row. For INELIGIBLE, the test also checks the losing conflict decision is stale. Its barrier is before the claim call and does not force a particular interleaving inside PostgreSQL.
- 報告（未検証）: 06-03:319, declaration 1, potential 1 — A. A controlled Map version change is committed after transaction start and before the callback reads eligibility; the test checks the new version, stale-selection INELIGIBLE, and zero reservations. It does not assert zero rows in all other receipt tables. The authoritative eligibility/binding comparison is at control-plane/src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:294-305,448-465.
- 報告（未検証）: Requirements evidence: spec/requirements/06-task-assignment.md:39-43 requires receipt rechecks, duplicate prevention and atomic rejection; spec/requirements/07-conflict-and-gates.md:172-178 requires current conflict inputs to be rechecked. Tests inject an eligibility reader, so they do not independently establish full production authorization wiring.
- 報告（未検証）: Selection tally, separate from intrinsic value: 11 potential cases discovered in ordinary check and statically skipped at DB-body guards, 0 explicitly selected in inspected dedicated DB gate lists, 0 observed executions. control-plane/tsconfig.control-plane-tests.json:81-82 includes both files; control-plane/package.json:43-45,51-53 and control-plane/scripts/quality/run-compiled-tests.ts:44-54,71-85,98-125 describe compilation/discovery/filtering. control-plane/.github/workflows/ci.yml:33-39 sets RUN_DATABASE_INTEGRATION=0; target files at 06-02:24-25,281-300 and 06-03:31-32,272-286 require enabled local awop_test. PR and manual dedicated lists are in control-plane/.github/workflows/ci.yml:41-105,158-199 and referenced gate actions. This is an execution-selection D overlay, not intrinsic D and not proof of a successful CI run.
- 報告（未検証）: Original reconciliation: the original report also assessed A=8 and U=3 and reported the same selection gap. The three U cases remain unresolved rather than being promoted to B/E without a matching real-boundary alternative. Current HEAD was not independently checked; the initial supplied git snapshot is not evidence of the source snapshot at review time.

## Follow-up

- If a removal decision is needed, compare the three U cases against specific real-DB alternatives with matching input, result and fault, including migration and dynamic references as applicable.
- If these DB guarantees are intended to run in CI, decide which cases belong in an explicitly selected database gate; do not treat their current skip as evidence that they are intrinsically low value.
