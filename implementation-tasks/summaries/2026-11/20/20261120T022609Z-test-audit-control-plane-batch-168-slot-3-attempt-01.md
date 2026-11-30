# test-audit-control-plane-batch-168 実行Summary

- Task: test-audit-control-plane-batch-168
- Worker: slot-3
- Attempt: f39fa66a-746d-4f44-8317-c4bdf4b768c3
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:26:09.688Z

## 実行結果

Static audit: 6 test declarations, 6 potential node:test cases, and no dynamically registered cases. Primary classification D=6; A=B=C=E=F=U=0. D describes absence from the configured clean CI test build, not low test value: each case also exercises security, transactional, or contract behavior. No tests were run.

## 変更Path

- なし

## 検証

- Static inspection of target, build configuration, CI workflow, compiled-test discovery, implementation, and requirements: Completed; no test execution or repository modifications, as required.

## Findings

- 報告（未検証）: CI entry: .github/workflows/ci.yml:18-39 runs npm run check; package.json:51-53 builds repository targets and runs compiled regular tests. tsconfig.control-plane-tests.json:38-160 and tsconfig.repository-remaining.json:33-104 do not include tests/unit/invite-acceptance.test.ts; tsconfig.repository-maintenance.json:28-37 does not include it either. Repository content search found no reference importing or directly executing the target test. scripts/quality/run-compiled-tests.ts:44-60,81-86,119-125 discovers compiled .test.js files only. Therefore clean configured CI does not compile or run these declarations. A leftover dist file could change a non-clean local run; no execution was performed to evaluate that scenario.
- 報告（未検証）: tests/unit/invite-acceptance.test.ts:336 — D, 'accepts once and passes one transaction to verification, Invite, Membership, and Audit'. Potential value A: successful result fields, accepted invite and member role/user, serializable transaction identity across ports, issuer checks, audit kind, and absence of plaintext code in result/audit. The transaction identity assertions support atomicity wiring, but the fake runner does not establish actual database atomicity. Requirements: requirements/12-acceptance-scenarios.md:263-271.
- 報告（未検証）: tests/unit/invite-acceptance.test.ts:367 — D, 'rechecks state, expiry, token digest, and issuer Admin before consuming the Code'. Potential value A: DENIED with no verification, membership or audit for ACCEPTED status, expiry exactly at fixed time, and mismatched token hash; separately checks issuer not admin and expired idle session deny before verification/membership. The three-record loop is inside one test, not three registrations; a failing iteration prevents later assertions.
- 報告（未検証）: tests/unit/invite-acceptance.test.ts:410 — D, 'does not accept on Identity mismatch or Code failure'. Potential value A: consumed verification for another user rejects with sanitized error, keeps invite pending and does not create membership or audit; REJECTED and EXHAUSTED verification outcomes deny and keep membership uncreated. These are three sequential scenarios in one registered case.
- 報告（未検証）: tests/unit/invite-acceptance.test.ts:453 — D, 'rolls back the Invite when Membership creation or acceptance Audit fails'. Potential value A: injected membership or audit failures produce sanitized exceptions and restore pending invite in the fake transaction runner. This detects service rollback signaling and sanitization, not real PostgreSQL rollback independently of the simulated runner.
- 報告（未検証）: tests/unit/invite-acceptance.test.ts:483 — D, 'maps only a Prisma Serializable conflict and sanitizes arbitrary exceptions'. Potential value A: genuine Prisma P2034 maps to CONFLICT, whereas a plain object with P2034 is rejected with a sanitized error. These two runner-failure scenarios share one declaration; similarity to other components is not evidence of an equivalent invite-acceptance boundary.
- 報告（未検証）: tests/unit/invite-acceptance.test.ts:492 — D, 'rolls back consumed confirmation codes for conflicts, existing membership and audit failure'. Potential value A: failed invite accept, ALREADY_MEMBER, and audit failure respectively cause fake transaction rollback of consumed code and invite; audit failure also restores simulated membership state. The conflict scenario deliberately mutates before returning null, checking the rollback path. The fake snapshots at tests/unit/invite-acceptance.test.ts:287-298 mean these assertions cannot alone prove production database atomicity.
- 報告（未検証）: Expansion parameters: no loop registers tests. The only data iteration is tests/unit/invite-acceptance.test.ts:368-374, with status ACCEPTED, expiresAt equal to fixedNow, and tokenHash old-hash; all belong to the single case at line 367. Other multiple scenarios are sequential within their declarations.
- 報告（未検証）: D is an execution classification overlapping possible A value; no B or E claim is made without a specific equivalent alternative at the same boundary. Some production integration coverage exists at tests/integration/awop-invite-production-composition.test.ts:127 and :260, but it does not by itself demonstrate equivalence for all assertions or injected failures in these unit cases. Uniqueness against every other test remains unverified.
- 報告（未検証）: The supplied initial git status reports commit 926772f consistent with the coordinator's baseline prefix; full HEAD identity and subsequent changes were not independently verified using Git.

## Follow-up

- なし
