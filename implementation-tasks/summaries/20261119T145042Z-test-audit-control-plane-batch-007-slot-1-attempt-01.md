# test-audit-control-plane-batch-007 実行Summary

- Task: test-audit-control-plane-batch-007
- Worker: slot-1
- Attempt: 245a335a-a29b-403d-9813-d93bcb5b241d
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T14:50:42.251Z

## 実行結果

Static, independent audit: 12 test declarations register 12 cases (02-06: 9; 02-07: 2; 02-08: 1). Primary counts: A=1, B=0, C=0, D=11, E=0, F=0, U=0. D records CI execution status, not lack of value: 10 D cases also exercise important security or database boundaries; their uniqueness relative to all other tests is not established. No tests were executed. Coordinator baseline 926772ffe2e8b13644de942190671860012db6c7 was supplied; current HEAD was not independently verified.

## 変更Path

- なし

## 検証

- Static inspection of three target files, package.json, CI workflow, database-gate actions, compiled test runner, and relevant requirements: Completed; no test execution or repository modification.

## Findings

- 報告（未検証）: Execution evidence: .github/workflows/ci.yml:33-39 sets RUN_DATABASE_INTEGRATION=0 for regular PR and dispatch checks. The PR-only critical gate lists neither 02-06 nor 02-07 (ci.yml:68-105); dispatch foundation/workflow/product gates list neither target in their action test-files. The 02-06 and 02-07 case guards therefore prevent their bodies running in the declared CI jobs. Absence from CI is not proof they cannot run locally. The 02-08 case is excluded from regular check as a database-gate test (package.json:45,52; scripts/quality/run-compiled-tests.ts:98-110) and explicitly selected by the dispatch-only foundation gate (.github/actions/run-foundation-database-gates/action.yml:13-17; ci.yml:158-191); its gate sets integration opt-in (.github/actions/run-database-gate/action.yml:31-35). It is not a PR critical gate.
- 報告（未検証）: tests/integration/awop-02-06-confirmation-code.test.ts:385 — D: dedicated integration requires loopback awop_test database. Asserts configuration validity when opted in; before hook independently throws for invalid opted-in configuration (:312-315), so test-level incremental value is uncertain. Skipped when opt-in is off.
- 報告（未検証）: tests/integration/awop-02-06-confirmation-code.test.ts:393 — D; important underlying value: deployed migration exists and actual DB schema has digest, invite and restore-generation columns but no code column (:397-424), supporting hash-only persistence required by requirements/02-project-access.md:55-61. It does not prove all plaintext storage is absent.
- 報告（未検証）: tests/integration/awop-02-06-confirmation-code.test.ts:428 — D; important underlying value: real transaction consumes code, recording audit observes CONSUMED, code omitted from audit input, invite stays pending and membership is not created (:434-469). Recording port is not the production audit writer.
- 報告（未検証）: tests/integration/awop-02-06-confirmation-code.test.ts:474 — D; important underlying value: exact expiry boundary rejects, marks code EXPIRED without attempts, records rejection and leaves invite pending (:480-495).
- 報告（未検証）: tests/integration/awop-02-06-confirmation-code.test.ts:500 — D; important underlying value: reissue revokes generation 1, old code rejects, generation 2 succeeds, and mismatched user rejects without incrementing attempts (:504-568). Both scenarios are assertions inside one registered case.
- 報告（未検証）: tests/integration/awop-02-06-confirmation-code.test.ts:572 — D; important underlying value: null session and cross-project context both reject without code mutation or audit append (:579-598).
- 報告（未検証）: tests/integration/awop-02-06-confirmation-code.test.ts:602 — D; important underlying value: two database clients concurrently verify the same code; one consumes and one rejects, with persisted state and audit count asserted (:610-640). A mock-only test cannot establish the same DB concurrency guarantee.
- 報告（未検証）: tests/integration/awop-02-06-confirmation-code.test.ts:647 — D; important underlying value: five incorrect inputs exhaust the code, subsequent incorrect and correct inputs reject, and attempts/audit inputs are checked (:654-687). The five-iteration loop performs operations within one test, not five registered cases.
- 報告（未検証）: tests/integration/awop-02-06-confirmation-code.test.ts:691 — D; important underlying value: injected audit append failure causes real transaction rollback of status and attempts, no membership, and sanitized error (:698-723).
- 報告（未検証）: tests/integration/awop-02-07-project-scope.test.ts:1127 — D; important underlying value: DB-backed Browser and Runner authorization decisions, cross-project denial, revoked membership, forged owner/verifier rejection, queue claim and artifact create/read, cross-project/raw-context rejection and absence of unwanted DB/body changes (:1195-1444). Downstream-denial checks use test-defined wrappers and a stub Runner verifier, not complete production HTTP/Runner wiring. Requirements: requirements/02-project-access.md:111-123.
- 報告（未検証）: tests/integration/awop-02-07-project-scope.test.ts:1451 — D; important underlying value: active-claim collision yields reservation conflict and leaves project counts, task state and queue state unchanged in the DB (:1462-1519).
- 報告（未検証）: tests/integration/awop-02-08-project-access-production.test.ts:662 — A: dispatch foundation gate exercises production role route composition and DB: audit collision rollback, legacy permission-edit rejection, active-task role/leave fail-closed, last-admin protection, successful no-active-task role/leave, project-specific binding revocation, authorization denial and repeated leave rejection (:721-1048). It is one large case, not separately registered cases. Requirements include fixed permissions and cross-project isolation (requirements/02-project-access.md:67-81,111-121). The collision fixture uses a transaction facade and savepoints (:115-161), so it is not an unmodified deployment stack.
- 報告（未検証）: Dynamic registration parameters: none. Fixture loops create database records or repeat calls, including five incorrect code attempts; they do not register tests. No B/E recommendation is made because a specific equivalent alternate boundary, result and fault has not been established; no F conclusion is inferred from legacy request coverage.
- 報告（未検証）: CI claims are static configuration analysis, not an observed run. 02-06 and 02-07 bodies are D under current declared CI configuration, but their behavioral importance and any uniqueness remain separate questions. Real DB setup, skip rates, gate success and baseline HEAD were not verified by execution.

## Follow-up

- なし
