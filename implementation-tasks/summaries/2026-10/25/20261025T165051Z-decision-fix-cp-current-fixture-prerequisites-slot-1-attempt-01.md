# decision-fix-cp-current-fixture-prerequisites 実行Summary

- Task: decision-fix-cp-current-fixture-prerequisites
- Worker: slot-1
- Attempt: 9747c32b-54a5-4de3-9457-513925fef0c8
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-25T16:50:51.651Z

## 実行結果

Completed the source/strict candidate in exactly the three authorized integration files. Added finite admission limits and safe rejection diagnostics, corrected and verified the 54-row permission matrix, and added real Outbox delivery plus Result/ACK rollback assertions. Functional acceptance remains pending Root's real DB gates.

## 変更Path

- tests/integration/awop-04-13-result-continuation.test.ts
- tests/integration/awop-12-02-control-plane-fixture.test.ts
- tests/integration/awop-12-04-concurrency-faults.test.ts

## 検証

- node [local path omitted] prepare: Passed: original hashes match the contract; zero unrelated source/test/migration drift; 212 unrelated assertions preserved. Selected exactly two C1 Explore registrations, retaining all other imports/helpers/hooks except the absent-recovery import; documented all eight omitted registrations.
- node [local path omitted] compile: Passed on final snapshot: zero strict diagnostics, 671 sources, eight roots, 468 fresh emitted files. Both full Foundation files and both affected fixture owners are actual program members.
- node_modules/.bin/eslint tests/integration/awop-04-13-result-continuation.test.ts tests/integration/awop-12-02-control-plane-fixture.test.ts tests/integration/awop-12-04-concurrency-faults.test.ts: Passed with no diagnostics.
- env -u RUN_DATABASE_INTEGRATION -u DATABASE_URL -u TEST_DATABASE_URL node --test [local path omitted] [local path omitted] [local path omitted] 17 passed, zero failures, zero skips. Final emitted unit modules and their production dependency closure are byte-identical to this passing run.
- node [local path omitted] finalize: Passed: three applied targets match; 659 installed dependency fingerprints captured; all 1608 relative imports resolve within fresh emit using installed standard Jiti. Initial literal-only probe failed on 21 existing extensionless imports; those remain documented.
- git diff --check: Passed using the exact supplied command.

## Findings

- 報告（未検証）: Service limits are Claim/Lease/Reservation/Execution=32 and Outbox=128. Conservative occupancy bounds cover all 19 C1 fixture iterations plus four D1 fixtures and one extra Execution: at most 24 receipt resources and 99 Outbox rows. Project limits=5 and safety capacity=2 remain unchanged. QUEUE_FULL was not observed.
- 報告（未検証）: Permission assertions compare all persisted project/role/operation/enabled combinations with the current catalog and explicitly require TASK_PLAN_REVIEW enabled for Admin/Member and disabled for Viewer. Both initialization passes, snapshots, negatives and residual-zero cleanup remain.
- 報告（未検証）: The stale fixture preserves PENDING/null sentAt and legacy missing-Lease authorization. It checks real ACK-failure rollback, calls real claimNext, verifies SENT delivery identity, then verifies ACK and exactly one Result before creating the new attempt. Both stale replay denials, durable snapshots and safe Audit assertions remain.
- 報告（未検証）: Private evidence is retained at [local path omitted] original/applied source snapshots, prior iteration, complete diffs, selection manifest, AST evidence, compiler/resolver/dependency/emit fingerprints and logs. No production source, schema, migration, shared fixture owner or Group2 file was edited.
- 報告（未検証）: Reviewed file growth was 749→757, 408→435 and 404→438 lines. Checks remain beside their existing fixtures; no extraction or unrelated cleanup was needed. No newly obsolete code was found.
- 報告（未検証）: The private tool's initial bootstrap failed with TS5112; adding the required explicit --ignoreConfig resolved it. Every tool revision passed strict compilation before execution. No DB integration, migration, service connection, delegation or commit was performed.

## Follow-up

- Root: after dispatch/reservation checks, recheck concurrent facade factory signatures and final hashes; run the original seven D1 plus two selected C1 gates and relevant Foundation real-DB groups on fresh current emit, with mandatory cases non-skip and the standard Jiti loader.
- Retain the missing C2/full-C1 limitation, parent-child reservation separation, separate Group2 work, final-head npm run check and required CI obligations. This candidate does not establish functional acceptance.
