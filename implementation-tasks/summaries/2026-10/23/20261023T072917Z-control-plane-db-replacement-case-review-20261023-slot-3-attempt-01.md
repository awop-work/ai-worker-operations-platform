# control-plane-db-replacement-case-review-20261023 実行Summary

- Task: control-plane-db-replacement-case-review-20261023
- Worker: slot-3
- Attempt: 42d1aba6-c060-472b-b179-094eaf7da0d5
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-23T07:29:17.112Z

## 実行結果

Completed the scoped read-only review. No introduced actionable defects found. C12 retirement is complete; C13 and C14 retirement remains pending. This report does not accept the implementation tasks or verify final registration/integrated regression.

## 変更Path

- なし

## 検証

- git rev-parse HEAD; scoped git diff and complete test-source reads: Reviewed working-tree changes against HEAD 93ca4c41936eb79ef1723899aabe3c2238b3f7de, including the deleted 301-line Claim C2 suite, all changed test bodies, and the declared mapping owners.
- shasum -a 256 on the six current review targets: Current hashes match formal Coordinator evidence: C11 Cancel 1e92648f72435bf507084e6c2b0e938cb64e0d6645c0fec04df694028ff6b526; C12 admission 1f1f45f110d2610e4c0662683db48d262643b1179df2e45af4fc760f370bfcce; C13 Gate 7486ffb76bd540d105ce759eacb685e5a69aff8092304e29d8bab194f972f702; Browser b409674d77cc8f62546fd3d65f9e965d3abac44bda174dd13d4f9e010d8a965b; C14 restore 480b46bc58ae2fb857aa153c98a4c4836247578e4e7b902a526340208a6bbd36. Legacy generation remains e14e89a843a05ac0496fa2f8d8e6c0f08ce4cc1aab2bf95c9a35353016822216.
- Read-only inspection of production contracts, schema/migrations, requirements and formal C11–C14 tickets: No DB, compiler, tests, installation, network connection, repository modification or delegation performed. C15 WAITING/R4 test files and shared compiler/CI configuration were not read.

## Findings

- 報告（未検証）: INTRODUCED DEFECTS: No findings.
- 報告（未検証）: C11 — tests/integration/awop-07-11-c2-cancel-auth-offline-races.test.ts:272 adds exactly the scoped three-line automation-settings deletion before Project deletion inside the existing cleanup transaction. This matches the automatic child insertion and restrictive FK in prisma/migrations/00000000000046_awop_09_19_c5_automation_settings/migration.sql:15. Successful append-only Audit retention and existing assertions remain unchanged.
- 報告（未検証）: C12 — tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:670 exercises sequential committed replay through the real root client, without forcing replayPreflight. It asserts receipt equality, exactly one row of each receipt type, full receipt-row equality afterward, and unchanged Task/Queue state, versions and dequeue time. The later replay clock makes accidental Lease renewal detectable. Production resolves PRESENT from persisted outbox at src/control-server/task-assignment/claim-reservation/claim-reservation-replay.ts:102 and returns the durable receipt at claim-reservation-transaction.ts:425.
- 報告（未検証）: C12 legacy mapping — the retired stale-Permission case maps to admission-transaction.test.ts:734 plus unit stale-permission/retry assertions. The retired constraint-failure case maps to admission-transaction.test.ts:1183 for complete atomic rollback and tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:1064 for a real outbox identity collision, rejected-child rollback and surviving sibling receipt. These cover the safety outcomes without claiming an identical Claim-primary-key collision.
- 報告（未検証）: C12 legacy mapping — duplicate replay maps to admission-transaction.test.ts:670, with concurrent admission at :603 and child ABSENT-race/changed-payload coverage at awop-06-04-child-task-receipt-transaction.test.ts:1258 and :1345. Synthetic reader-failure persistence handling maps to tests/unit/awop-06-02-C2-claim-failure-recovery.test.ts:446 for stable persistence-error conversion and rollback; :459 and :486 retain retry and latest-permission behavior. The unit outbox failure is not an identical real-DB reader-failure scenario. Private reader counts are not the replacement safety contract.
- 報告（未検証）: C13 — tests/integration/awop-07-07-c2-gate-auth-race.test.ts:130 and :269 correctly use PROJECT_VIEW, matching src/control-server/gate/human-gate-authorization.ts:24 and :385. The two-client simultaneous-decision case retains exactly one success, one typed conflict refusal, Gate version/status, one history entry, one Decision and one accepted Audit. It tests concurrent decisions, not a permission-revocation race. Production rechecks membership/permission and performs CAS, Decision and Audit writes in one Serializable transaction at src/control-server/persistence/human-gate-decision-repository.ts:1143.
- 報告（未検証）: C13 — tests/integration/awop-09-04-c1-i1-human-gate-browser-api.test.ts:485 adds meaningful RETURN requirements and direct APPROVE-before-RESUBMIT refusal assertions: HTTP 409, stable public error, unchanged complete Gate row, and unchanged Decision/Audit counts. The existing four RETURN/RESUBMIT history transitions remain. The reassignment case at :751 preserves sequential ESCALATE, old-approver refusal, new-approver approval and persisted history/Decision/Audit. These align with requirements/07-conflict-and-gates.md §12.4.
- 報告（未検証）: C14 — tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts:116 calls production assertCurrentGeneration(transaction), checks equal acceptance and older/future public rejection type/code/message, observes unchanged committed state during the transaction, and requires the identity-checked rollback sentinel. The fixture at :61 restores the actually observed current generation and deletes only reserved generation IDs matching its reason code. The nested failure case at :201 checks restoration of a nonzero prior generation. Production fence behavior is at src/control-server/persistence/generation-fence.ts:301.
- 報告（未検証）: KNOWN PENDING RETIREMENT — C13 retains the duplicate direct-terminal and positive ESCALATE cases at tests/integration/awop-07-07-c2-gate-auth-race.test.ts:391 and :448. C14 retains tests/integration/awop-01-04-generation-fence.test.ts:89, including its hardcoded reset-to-zero cleanup. These are explicitly unfinished assigned retirement work, separate from introduced defects. C12's legacy integration file is already deleted, consistent with implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-35-C12/20261023T072200Z-slot-1-attempt-02.md.
- 報告（未検証）: UNCHANGED COVERAGE LIMITS — admission uses explicit eligibility/conflict seams; the new replay case does not establish full production eligibility composition. Existing child receipt cleanup omits the trigger-created automation-settings row before Project deletion at tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:444; its mapping does not establish a newly successful current-schema run. C14 preserves the restore-boundary advancement case, but it does not seed and assert every invalidation target or prove rollback after a mid-invalidation failure. Neither generation suite tests rejection of a second current row.
- 報告（未検証）: INHERITED DB EVIDENCE — formal tickets record C11 six passes at AWOP-10-35-C11-database-test-ownership.md:39, C12 ten at AWOP-10-35-C12-receipt-waiting-test-ownership.md:46, corrected C13/Browser twelve at AWOP-10-35-C13-human-gate-test-ownership.md:55, and C14 three at AWOP-10-35-C14-generation-test-ownership.md:47, under implementation-tasks/10-deployment-and-quality/tickets/. Current target hashes match those records. These are Coordinator-attributed results, not reviewer executions; lifecycle registration claims remain documentary because shared configuration is outside this review.

## Follow-up

- Assigned implementers should finish the documented C13 duplicate-case and C14 wrapper-suite retirements, preserving the mapped current assertions.
- Coordinator retains final registration/discovery verification, validation of the narrowed retirement snapshots, integrated regression and formal implementation acceptance.
