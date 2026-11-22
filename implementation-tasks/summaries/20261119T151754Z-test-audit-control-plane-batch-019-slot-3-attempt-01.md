# test-audit-control-plane-batch-019 実行Summary

- Task: test-audit-control-plane-batch-019
- Worker: slot-3
- Attempt: d193ce65-b7cc-494c-b4c1-467e612becf6
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T15:17:54.595Z

## 実行結果

Static audit: 15 test() declarations expand to 25 runtime cases. Primary counts: A=15, D=9, U=1; B=C=E=F=0. D describes the inspected CI execution gap, not low test value: all nine D cases also exercise potentially important behavior. Classifications of A reflect the inspected evidence, not a proof that no equivalent test exists anywhere. Partial because exhaustive matching-alternative and baseline-commit verification were not possible within the read-only evidence gathered. No tests were executed.

## 変更Path

- なし

## 検証

- Static inspection only: package.json, CI workflow and action registrations, test source and selected unit alternatives: No tests or commands executed; execution claims are derived from source configuration, not an observed CI run.

## Findings

- 報告（未検証）: Execution evidence: package.json:43-45,52 and scripts/quality/run-compiled-tests.ts:71-122 discover compiled tests; scripts/quality/database-gate-test-paths.ts:4-9,109-123 excludes registered database gates from regular checks. .github/workflows/ci.yml:33-39 sets RUN_DATABASE_INTEGRATION=0. The database matrix and request intake gate run on workflow_dispatch, not pull_request (.github/workflows/ci.yml:112-151,158-199). Thus manually dispatched database coverage must not be described as PR coverage.
- 報告（未検証）: tests/integration/awop-05-02-pairing-store.test.ts:188 — D; potentially A: dedicated PostgreSQL verifies stored digest differs from bearer, canonical origin and generation, then expiry rejects consumption without changing PENDING. No tsconfig or CI reference to this top-level file was found; it is not covered by the nested-file glob in tsconfig.control-plane-tests.json:141. Five declared cases are therefore not shown to execute in CI.
- 報告（未検証）: tests/integration/awop-05-02-pairing-store.test.ts:228 — D; potentially A: real transaction creates one Runner and replay returns the same Runner, with persistent registration and count one. Memory alternative tests/unit/awop-05-02-pairing.test.ts:450-513 covers replay but does not establish PostgreSQL transaction behavior.
- 報告（未検証）: tests/integration/awop-05-02-pairing-store.test.ts:296 — D; potentially A: handler throws after actual Runner insert; database rollback preserves PENDING and permits a subsequent successful registration. Unit alternative tests/unit/awop-05-02-pairing.test.ts:450-513 injects create failure before success, not a real post-insert rollback.
- 報告（未検証）: tests/integration/awop-05-02-pairing-store.test.ts:372 — D; potentially A: wrong origin leaves PENDING, competing clients yield exactly one consume winner, and later replay fails. This tests a real concurrent database boundary.
- 報告（未検証）: tests/integration/awop-05-02-pairing-store.test.ts:421 — D; potentially A: externally revoked pairing remains revoked and cannot be consumed. Distinct execution from ordinary expiry; alternate coverage not established.
- 報告（未検証）: tests/integration/awop-05-07-repository-runner-binding.test.ts:318 — D; potentially A: real DB persists separate repository/owner authorization and verifies ALLOWED→REVOKED→ALLOWED versions 0→1→2 and readback. tsconfig.repository-remaining.json:86 compiles it, but regular CI sets opt-in off, each test skips at :320/:393/:478, and no database gate reference was found.
- 報告（未検証）: tests/integration/awop-05-07-repository-runner-binding.test.ts:391 — D; potentially A: forged same-project authorization cannot authorize/revoke; malformed transactional revocation rolls back previous update. tests/unit/repository-runner-binding.test.ts:602-623 covers forged decisions on a memory fixture but not the real transaction rollback, so it is not a complete B/E alternative.
- 報告（未検証）: tests/integration/awop-05-07-repository-runner-binding.test.ts:476 — D; potentially A: rejects wrong owner, forged owner field, cross-project/owner references, stale version and disabled parent, preserving ALLOWED binding. tests/unit/repository-runner-binding.test.ts:625-679 overlaps some denial inputs using memory state; full real-boundary equivalence is not established.
- 報告（未検証）: tests/integration/awop-05-10-r7-pairing-codes.test.ts:120 — A: issue, register and credential issuance against PostgreSQL; stored pairing is consumed, credential is digested, reuse requires reauthentication. Foundation manual database gate: .github/actions/run-foundation-database-gates/action.yml:7-11. Requirements: spec requirements/05-local-runner.md:40-48.
- 報告（未検証）: tests/integration/awop-05-10-r7-signed-onboarding.test.ts:547 — D; potentially A: signed App onboarding through production TLS route, credential persistence, connected Session and owner read. Compiled by tsconfig.control-plane-tests.json:131 but skipped with regular CI's RUN_DATABASE_INTEGRATION=0; no gate reference was found. When opted in, before hook requires macOS and an explicitly supplied signed/notarized App (:323-326), so a generic database opt-in alone is insufficient. Do not infer that its assertions have no value.
- 報告（未検証）: tests/integration/awop-05-10-r72/question-read.test.ts:104 — A: Web-visible questions persist from Runner CLARIFYING; repeated GET preserves ordering and state; answers resolve only matching question, retain ordered history and create no Task. Dedicated bootstrap asserts all seven cases pass: tests/integration/awop-05-10-r72/database.ts:39-50; execution is in the manually dispatched request-intake gate (.github/workflows/ci.yml:143-151; tests/fixtures/pr-integration-database.ts:49).
- 報告（未検証）: tests/integration/awop-05-10-r72/question-read.test.ts:133 — six A runtime cases from denial array at :132: other-project uses a foreign project; other-person uses another authenticated member; left-membership marks membership LEFT; revoked-session revokes browser session; expired-session expires idle session; restore-generation changes the session generation. Each asserts 404, no question IDs/text in response, and unchanged question rows (:133-158). These are six cases from one static declaration, not six declarations.
- 報告（未検証）: tests/integration/awop-05-11-c1-task-transport.test.ts:601 — A: the single broad case covers competing claims, expired-claim retry, duplicate result/event/artifact, ACK repair, safe summaries, heartbeat and lease updates, cross-project/conflicting-result rejection, membership LEFT and REVOKED without mutations, restart and stale credential/session rejection. The LEFT/REVOKED loop at :1033 is two checks inside one case, not two registrations. Manual product gate: .github/actions/run-product-database-gates/action.yml:7-13.
- 報告（未検証）: tests/integration/awop-05-11-c1-task-transport.test.ts:1155 — four A runtime cases generated by :1154: event, artifact, git-direct, git-queued. Each revokes the repository binding between authorization and write, expects rejection, checks DB counts unchanged and volume absence; artifact and queued Git use different write paths (:1177-1233). Transaction-count assertion at :1222 is implementation-sensitive, but does not make the security behavior C.
- 報告（未検証）: tests/integration/awop-05-11-c1-task-transport.test.ts:1237 — U: artifact ingress without configured storage rejects and leaves metadata unchanged. It is a meaningful fail-closed condition, but neither uniqueness nor a specific equivalent unit-level alternative was established.
- 報告（未検証）: tests/integration/awop-05-11-c1-task-transport.test.ts:1256 — A: actual PostgreSQL blocking observation verifies an event write holding the binding lock commits before concurrent revoke; later writes are rejected and exactly one event remains. The transaction interception coordinates the race; database outcome is the substantive assertion.
- 報告（未検証）: tests/integration/awop-05-11-c3-artifact-production-wiring.test.ts:580 — A: production owner route accepts structured VALIDATION and INTEGRATION artifacts, replay is accepted, LOG_EXCERPT and forged confirmation metadata are rejected without metadata/audit, encrypted body decrypts, and restart preserves handling and runner audit attribution. Loops at :620 and :682 are assertions inside one registered case. Manual product gate: .github/actions/run-product-database-gates/action.yml:15-21.
- 報告（未検証）: Counts by file, static declarations → runtime cases: pairing store 5→5; repository binding 3→3; pairing codes 1→1; signed onboarding 1→1; question read 2→7; task transport 4→7; artifact production 1→1. Total 17→25. The earlier total of 15 declarations in the summary is corrected here: 17 is the actual declaration count.
- 報告（未検証）: Baseline: supplied coordinator baseline is 926772ffe2e8b13644de942190671860012db6c7; the supplied starting snapshot shows matching short HEAD 926772f, but the current full HEAD and working tree were not independently inspected. No evidence of later changes was observed in files read.

## Follow-up

- Independently verify full HEAD and working tree against 926772ffe2e8b13644de942190671860012db6c7 using a read-only git status/revision check.
- For each proposed A or D-overlapping-A case, compare relevant repository tests at the same input, observed outcome, fault and real boundary before asserting uniqueness or deleting anything; specifically resolve the missing-storage U case.
- Check whether the five pairing-store cases are intended to be compiled and whether signed-onboarding has an independently managed CI entry outside the inspected repository. Restore execution separately from any optimization decision.
