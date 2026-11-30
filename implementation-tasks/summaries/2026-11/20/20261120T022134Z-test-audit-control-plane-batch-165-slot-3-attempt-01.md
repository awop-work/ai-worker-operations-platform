# test-audit-control-plane-batch-165 実行Summary

- Task: test-audit-control-plane-batch-165
- Worker: slot-3
- Attempt: 9247ab3a-0214-402f-bb87-03ca59b15ebe
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:21:34.332Z

## 実行結果

Static, independent audit: 15 test declarations register 15 top-level runtime cases: repository ownership 10, claim admission 2, queue admission 3. Primary categories: A=11, U=4, B=C=D=E=F=0. Loops inside test callbacks exercise multiple parameters but do not register additional test cases. Classification reflects evidence found, not a proof that no uninspected equivalent exists. No tests were executed, no repository files changed, and current HEAD was not independently verified against baseline 926772ffe2e8b13644de942190671860012db6c7.

## 変更Path

- なし

## 検証

- Static inspection of target files, package.json, tsconfig.control-plane-tests.json, compiled test runner, database gate exclusion logic, CI workflow, selected requirement and comparison-test locations: Completed without execution. No independent git HEAD verification tool was available; no evidence of changes after the supplied baseline was observed.

## Findings

- 報告（未検証）: Legend: RO=tests/unit/control-server/repository-ownership/repository-ownership.test.ts; CR=tests/unit/control-server/task-assignment/queue/claim-reservation-admission.test.ts; QA=tests/unit/control-server/task-assignment/queue/queue-admission.test.ts. Requirement evidence: requirements/12-acceptance-scenarios.md:293,322 and requirements/13-decisions.md:41 specify cross-project ownership, nondisclosure, pre-transfer safety, and bounded admission.
- 報告（未検証）: RO:233 — A — registration rejects invalid membership before mutation; five in-test iterations mutate projectId, userId, roleKey=MEMBER, status=LEFT, leftAt; each checks an ownership error and no repository row. Authorization boundary, although assertions do not require a particular rejection code.
- 報告（未検証）: RO:249 — U — canonicalization absorbs branch/display name and SSH/HTTPS aliases, distinguishes fork, rejects conflicting aliases, fragment and cyclic input. Multiple assertions exercise security-relevant identity inputs; uniqueness versus existing alternatives not established.
- 報告（未検証）: RO:286 — U — checks default HTTPS 443, SSH 22, git+ssh 22, git implicit/9418 and nondefault 8443, 2222, 2223, 9419. In-body loop over five aliases, not generated tests; identity correctness matters but independent uniqueness not established.
- 報告（未検証）: RO:317 — A — registers same canonical identity across projects; asserts conflict code, non-disclosing error, scoped rejection event and absence of normalized identifier in audit metadata. Directly detects ownership and information disclosure failures.
- 報告（未検証）: RO:344 — A — two operations × four in-body injected failures: register/unregister and P2002, P2034, generic storage error, already-issued ownership error. Checks error mapping, retained identity of the issued error, conflict rejection audit and unchanged repository state. Does not establish actual database rollback or concurrent behavior.
- 報告（未検証）: RO:390 — A — register and unregister each inject transaction conflict followed by audit-storage failure; checks audit-failure precedence, two attempts, no audit and no repository mutation. The attempt count is mock detail, but the externally meaningful error precedence remains.
- 報告（未検証）: RO:412 — A — HELD_LEASE blocks unregister and preserves ACTIVE status; clearing it allows disable/version increment, subsequent re-registration and preserved disabled history plus re-registration audit. Covers multiple safety and lifecycle observations.
- 報告（未検証）: RO:457 — U — six in-body parameters RUNNING_TASK, ACTIVE_CLAIM, HELD_LEASE, HELD_CHANGE_RESERVATION, ACTIVE_RUNNER_BINDING, UNCONFIRMED_EXTERNAL_GIT_OPERATION each inject a safety-port reason and assert rejected unregister and ACTIVE row. HELD_LEASE overlaps RO:412, but other reasons are passed through the same mocked port; whether each adds meaningful distinct fault detection is not established. Does not verify production detection of each blocker.
- 報告（未検証）: RO:498 — U — stale generation on register and unregister checks stable rejection codes, nondisclosure, unchanged rows, two correctly scoped rejection audit events and safe metadata. Related real-DB case tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:1036 exists, but equivalence of all asserted outcomes and regular-CI availability was not fully established; do not label B.
- 報告（未検証）: RO:570 — A — injected audit append failure during registration must surface audit-failed code and leave repository and audit maps empty. This detects repository-level transactional wiring using a rollback-capable memory double, not actual PostgreSQL atomicity.
- 報告（未検証）: CR:303 — A — with project claim usage at limit, receipt is rejected with PROJECT_CLAIM_LIMIT and measured retry timestamp before any mocked receipt write; checks integration of admission decision with claim transaction path. Conflict-decision recheck is explicitly stubbed at CR:24–28.
- 報告（未検証）: CR:322 — A — durable-client-shaped double with omitted policy rejects receipt with ADMISSION_POLICY_INCOMPLETE. This checks fail-closed transaction entry, not a real Prisma connection.
- 報告（未検証）: QA:31 — A — project runnable queue at limit yields stable project-specific reason, retryability and retry timestamp, detecting queue admission result regressions.
- 報告（未検証）: QA:54 — A — missing measured dimension/policy rejects with ADMISSION_POLICY_INCOMPLETE, null retry time and nonretryable status; distinct ENQUEUE predicate boundary from CR:322.
- 報告（未検証）: QA:78 — A — RECEIVE with project EXECUTION limit zero rejects with EXECUTION_LIMIT_DENIED, PROJECT scope and EXECUTION resource; detects inclusion of execution dimension in aggregate receipt admission.
- 報告（未検証）: Execution status is separate from test value: .github/workflows/ci.yml:17–39 runs npm run check for pull_request and workflow_dispatch; package.json:51–55 builds and runs regular compiled tests; tsconfig.control-plane-tests.json:71–72 includes both target directories; scripts/quality/run-compiled-tests.ts:44–60,81–86,98–122 discovers compiled .test.js files and invokes node --test. scripts/quality/database-gate-test-paths.ts:11–13,126–153 excludes only registered integration paths, not these unit files. All 15 are statically expected to run in the regular check if build and preceding steps succeed; none has a local skip condition. This is not evidence of an actual successful CI run.
- 報告（未検証）: Real-boundary comparisons are not automatically B or E: CI separately lists the ownership and admission PostgreSQL tests at .github/workflows/ci.yml:81,87; tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:603 covers concurrent receipt admission and rollback, a different boundary and fault from the unit double. Preserve those real-database guarantees when optimizing; no expensive real-boundary test was assigned E in this batch.
- 報告（未検証）: No dynamic test registration was found in these three files: every loop described runs within an already registered top-level test. A failing assertion can terminate a callback before subsequent parameters execute. Primary classifications and execution status can overlap; D was not inferred merely from a mock, a weak assertion, or lack of runtime evidence.

## Follow-up

- なし
