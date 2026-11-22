# test-audit-cp-safety-product-followup 実行Summary

- Task: test-audit-cp-safety-product-followup
- Worker: slot-1
- Attempt: a372720e-872f-45c9-9831-c79e445bf9e8
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T14:17:09.060Z

## 実行結果

Read-only audit: 11 syntactic test registrations expand to 15 cases. Primary classifications: A 14, U 1; D additionally flags one ineffective stated setup. No B, C, E or F established. No tests were executed; CI selection is not evidence of execution.

## 変更Path

- なし

## 検証

- Read-only source, test, requirements, ticket and CI inspection: Completed; tests, database connections and external services were not run or accessed.

## Findings

- 報告（未検証）: Scope and method: all case references below are relative to tests/integration/awop-06-09-r4-safety-product-paths.test.ts. A means retain for an important observed boundary, not a claim that the case alone proves every requirement. U means its optimization value cannot be resolved from the available comparison. D is an independent effectiveness flag, not a replacement for a value classification.
- 報告（未検証）: L524 — A: two durable HEARTBEAT enqueue/dispatch cycles with different proposed IDs retain one operation identity and advance persisted session version to 2. Exercises repository and DB with fixed clock; not HTTP or actual concurrent heartbeats. The in-memory scheduler tests at tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts:122 exercise priority/deduplication, not this persisted version/identity sequence.
- 報告（未検証）: L583 — A: expired Lease discovery and dispatch produce WAITING task/execution while Lease, Claim and Reservation remain held; repeat discovery yields zero and dispatch EMPTY. The alternatives at tests/integration/awop-06-06-waiting-lease-release.test.ts:915 concern WAITING scheduling fences, not expiry discovery and these persisted side effects.
- 報告（未検証）: L645 — A: expiry queued before a direct DB renewal/version increment dispatches without changing running Task or Execution or releasing the renewed Lease. L898 tests a different producer and release action; it does not replace this stale-expiry boundary.
- 報告（未検証）: L695 — A: authenticated-principal transport Result ingress persists one OperationResult; a subsequent repository dispatch observes EXECUTION_RESULT/SAFETY and an ACKNOWLEDGED durable marker. tests/integration/awop-05-11-c1-task-transport.test.ts:670 checks persistence and duplicate repair but the cited portion does not establish this dispatch observation.
- 報告（未検証）: L758, scenario expired=false (defined L750) — A: valid safe-stop on a current WAITING Lease persists result, leaves Lease held before dispatch, then dispatch releases it while Task stays WAITING and Claim/Reservation remain held. This distinguishes deferred worker release from ingress mutation.
- 報告（未検証）: L758, scenario expired=true (defined L754) — A: same observations for a currently expired WAITING Lease. It exercises a different acceptance branch than the unexpired case; the pair is not established as redundant.
- 報告（未検証）: L848, leaseState=current, proof=missing — A: missing stop field is rejected with ingress error; OperationResult stays absent and complete queried Outbox, TaskQueueEntry and Lease snapshots remain unchanged.
- 報告（未検証）: L848, leaseState=current, proof=invalid — A: STOP_REQUESTED instead of SAFE_STOP is rejected with the same observed no-write snapshots. This is malformed affirmative proof rather than absent proof.
- 報告（未検証）: L848, leaseState=expired, proof=missing — A: missing proof rejects and preserves the same queried records on expired WAITING Lease.
- 報告（未検証）: L848, leaseState=expired, proof=invalid — A: STOP_REQUESTED rejects and preserves the same queried records on expired WAITING Lease. The four-way matrix distinguishes state and proof shape; tests/unit/awop-06-09-r4-safety-product-paths.test.ts:33 only checks parser behavior and cannot establish DB rollback/no writes.
- 報告（未検証）: L898 — A: after accepted safe-stop ingress, direct Lease renewal/version change fences the later SAFE_STOP dispatch; the selected fields remain HELD at version 1 with renewed expiry. It does not assert releasedAt or concurrent interleaving.
- 報告（未検証）: L954 — A: with the pre-existing runner command acknowledged and an EXECUTION_RESULT internal marker persisted, Runner transport claim returns EMPTY. tests/unit/awop-06-09-r4-safety-product-paths.test.ts:44 uses a stubbed claimNext and verifies skipping a marker before returning a normal command; it cannot validate actual DB claim filtering.
- 報告（未検証）: L1025 — A: authenticated git-operation-report ingress accepts identical replay and rejects changed payload; Audit count is zero before EXECUTION_REPORT dispatch and the resulting Audit has ACCEPTED safe metadata. tests/integration/awop-05-11-c1-task-transport.test.ts:883 checks direct git audit sanitization, not this queued dispatch and replay/conflict sequence. This audit is git-operation-report, not proof that a separate Execution Report protocol exists. The append-only Audit fixture is intentionally retained, L1105–1108.
- 報告（未検証）: L1111 — A: with cancellation state and released Lease manually seeded, Safety CANCEL dispatch produces a claimable Runner CANCEL payload; its safe-stop Result is dispatched and command is ACKNOWLEDGED. Lease is already RELEASED before dispatch, so this is not evidence that the worker released it or that the public cancellation endpoint made the initial transition.
- 報告（未検証）: L1247 — U + D: it persists a pre-existing EXECUTION_RESULT marker, accepts another Result at configured capacity 1, and observes OperationResult count 1, ACKNOWLEDGED command and three Outbox rows. The title's full in-memory worker batch is not established: enqueueSafetyOperation only enqueues HEARTBEAT into its runtimeQueue (src/control-server/task-assignment/queue/queue-repository.ts:831–853); the occupying EXECUTION_RESULT is persisted, and no worker dispatch fills the batch. Separate repository instances also have separately constructed runtime queues (same source L787–810). Thus the assertion is meaningful for durable-row pressure but ineffective for the stated in-memory-full fault. Cost or a same-boundary replacement is not established.
- 報告（未検証）: Requirements: requirements/06-task-assignment.md:102 reserves safety capacity or a separate queue for Heartbeat, Cancel, Lease expiry, safe stop and Result/Report; implementation-tasks/06-task-assignment/tickets/AWOP-06-09-R4-safety-product-paths.md:16–31 requires product ingress, stale fencing and absence of partial state. The case-level claims above are narrower than those requirements; this file alone does not demonstrate production startup wiring, HTTP routes, actual Runner behavior, workload starvation resistance, injected rollback faults or concurrent race scheduling.
- 報告（未検証）: Real versus substituted boundaries: fixtures and state changes use Prisma against a dedicated PostgreSQL DB; authentication issues and verifies a fixture credential before passing the resulting principal directly to the transport (L351–371). Calls directly instantiate repositories/transports and manually dispatch; clock, IDs, HMAC key resolver and some preconditions are controlled. These are real DB/repository integration boundaries, not an end-to-end network or production worker process.
- 報告（未検証）: CI selection separate from value: .github/workflows/ci.yml:41–44,68–89 includes the entire file in the PR-only critical database gate after check, with concurrency 1. The gate action sets RUN_DATABASE_INTEGRATION=1 and validates TAP (.github/actions/run-database-gate/action.yml:28–35,79–88); the test itself additionally requires the dedicated local awop_test URL (L21–24,50–59) and otherwise calls context.skip. Regular check explicitly sets integration opt-in to 0 (ci.yml:33–39). Configuration establishes selection, not successful execution.
- 報告（未検証）: No evidence establishes a stable alternative with the same boundary, observation and fault for a B classification, redundant high cost with retained real-boundary coverage for E, or obsolete/unreachable behavior and compatibility for F. No proposed deletion follows from this audit.

## Follow-up

- If optimizing L1247, independently verify the actual shared worker-batch saturation seam and a real-boundary replacement before removing or relabeling its durable-pressure check. No implementation or test execution was performed.
