# test-audit-runner-batch-005 実行Summary

- Task: test-audit-runner-batch-005
- Worker: slot-1
- Attempt: e4c8739e-183a-4728-bdbb-f26bc02e3468
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T14:42:03.260Z

## 実行結果

Static, read-only audit: 18 test declarations, with 17 registered in the integration suite unless AWOP_RUN_APPROVED_REAL_GATES=1, in which case 18 register. Runtime-case counts are the same as declaration counts: loops inside test bodies are iterations, not separately registered tests. Primary classifications: A=14, D=1, U=3; B=C=E=F=0. A identifies a safety or user-flow boundary worth retaining, not proof that every assertion is unique. No tests were executed; no earlier audit classifications were used. The supplied initial Git status identifies ceec19c as HEAD, consistent with the coordinator baseline's prefix; the full current HEAD was not independently verified.

## 変更Path

- なし

## 検証

- Static inspection of target tests, fixture implementation, package.json, CI workflow and relevant requirements: Completed; no commands or tests executed, as required by the task contract.

## Findings

- 報告（未検証）: Execution and value overlap: package.json:15-16,21-23 excludes integration tests from npm test but includes both files in test:integration; .github/workflows/ci.yml:72-87 compiles and runs the integration suite on self-hosted macOS. The workflow does not explicitly set AWOP_RUN_APPROVED_REAL_GATES; an inherited runner environment cannot be ruled out. The realtime gate is unregistered when the variable is not exactly 1, not reported as skipped; CI's zero-skips check at .github/workflows/ci.yml:89-95 cannot detect that absence. Its conditional execution status does not negate its A value.
- 報告（未検証）: Evidence context: requirements/05-local-runner.md:66-70 and requirements/13-decisions.md:122-125 specify user-scope installation, safe rollback, protected non-target data and revocation; requirements/12-acceptance-scenarios.md:87 specifies heartbeat timing. Installation fixture imports real lifecycle and LaunchAgent modules at tests/fixtures/awop-05-10-c1-macos-installation/index.ts:17-45, but synthetic results do not establish signed distribution, actual launchd, notarization, or production acceptance.
- 報告（未検証）: tests/integration/awop-05-10-c1-macos-installation.test.ts:23 — A: fixed lifecycle checks install, update, uninstall, retained non-target markers, cleanup, transitions and redaction; explicitly asserts synthetic-only/release-blocker evidence, so it is not real-OS release verification.
- 報告（未検証）: tests/integration/awop-05-10-c1-macos-installation.test.ts:120 — A: one registered case iterates MIGRATION_FAILURE and STARTUP_FAILURE; verifies old current/state/version preserved, new version absent, safe stop, cleanup and failure-specific transition.
- 報告（未検証）: tests/integration/awop-05-10-c1-macos-installation.test.ts:159 — A: REVOCATION_FAILURE keeps distribution, state and credential sentinel after stopping service, reports blocker and requires cleanup; exercises failed self-revocation safety.
- 報告（未検証）: tests/integration/awop-05-10-c1-macos-installation.test.ts:192 — A: one registered case iterates LABEL_COLLISION, SIGNATURE_FAILURE, NOTARIZATION_FAILURE, CHECKSUM_FAILURE, PLATFORM_UNSUPPORTED; asserts blocker, production disabled, install not PASS, cleaned and sanitized. The LABEL_COLLISION iteration overlaps line 222 but the declaration also covers four distinct fault inputs; these are injected failures, not real signature or platform checks.
- 報告（未検証）: tests/integration/awop-05-10-c1-macos-installation.test.ts:222 — A: LABEL_COLLISION additionally checks the existing same-label service survives, no bootout occurs, and update/uninstall do not run; line 192 does not check those outcomes.
- 報告（未検証）: tests/integration/awop-05-10-c1-macos-installation.test.ts:254 — A: BOOTSTRAP_RESPONSE_LOST checks unknown outcome, later ownership confirmation and cleanup of attempt-owned service with one bootout.
- 報告（未検証）: tests/integration/awop-05-10-c1-macos-installation.test.ts:292 — A: BOOTSTRAP_RESPONSE_LOST_UNCONFIRMED retains attempt and avoids bootout when ownership is unknown; observes paused install and unconfirmed cleanup.
- 報告（未検証）: tests/integration/awop-05-10-c1-macos-installation.test.ts:327 — A: pre-existing wait executable induces launch failure; checks installed PAUSED state, blocker reason and no bootout.
- 報告（未検証）: tests/integration/awop-05-10-c1-macos-installation.test.ts:348 — U: one registered case, injected fs.cp failure, iterates (LABEL_COLLISION, LABEL_COLLISION), (BOOTSTRAP_RESPONSE_LOST, LAUNCH_AGENT_BOOTSTRAP_OUTCOME_UNKNOWN), (BOOTSTRAP_RESPONSE_LOST_UNCONFIRMED, LAUNCH_AGENT_BOOTSTRAP_OUTCOME_UNKNOWN), (NONE, LAUNCH_AGENT_START_NOT_CONFIRMED). Checks failed staging, emitted reason for each mode, cleanup and four copy calls. Mapping a pre-registration failure to future simulated failure modes may be fixture-specific; evidence is insufficient to classify its regression value as essential or low.
- 報告（未検証）: tests/integration/awop-05-10-c1-macos-installation.test.ts:387 — A: timeout-shaped SystemLaunchctl bootstrap result yields unknown ownership and retains attempt; tests the adapter/state-machine integration, not host launchd: tests/fixtures/awop-05-10-c1-macos-installation/index.ts:2381-2409 uses an injected executor.
- 報告（未検証）: tests/integration/awop-05-10-c1-macos-installation.test.ts:430 — A: CLEANUP_FAILURE verifies uninstall blocker and NOT_CONFIRMED cleanup rather than reporting successful cleanup.
- 報告（未検証）: tests/integration/awop-05-10-c1-macos-installation.test.ts:450 — A: activation and fixture lifecycle safety: missing distribution; loop parameters URL distribution, extra command, label, homeDirectory, environment, and testOnly=false; verifies rejection plus probe-before-initialize, repeated initialize, collision cleanup and probe-after-cleanup. All six loop inputs are assertions within one registered case.
- 報告（未検証）: tests/integration/awop-05-10-c1-macos-installation.test.ts:501 — A: missing selected distribution blocks install/update/uninstall, disables production and leaves no persisted attempt state.
- 報告（未検証）: tests/integration/awop-05-10-c1-realtime-runner.test.ts:64 — A, conditional registration: real-clock distribution lifecycle checks heartbeat and lease timing, shutdown, reconnect identity/session/availability, transitions, cleanup and redaction. registerApprovedRealGateTest at lines 21-35 registers this options-form case only if AWOP_RUN_APPROVED_REAL_GATES=1. No assertion here establishes real external service behavior.
- 報告（未検証）: tests/integration/awop-05-10-c1-realtime-runner.test.ts:166 — U: missing distribution is rejected at fixture construction before runtime; value relative to other fixture validation coverage is uncertain, with no verified equivalent alternate.
- 報告（未検証）: tests/integration/awop-05-10-c1-realtime-runner.test.ts:175 — U: unavailable entrypoint rejects and cleans; non-test activation and URL distribution are rejected. These detect fixture input and cleanup behavior, but uniqueness and public-contract value are unestablished.
- 報告（未検証）: tests/integration/awop-05-10-c1-realtime-runner.test.ts:211 — D for the named failure-detection purpose: no unconfirmed cleanup is induced, run() is never called, and assertions expect CLEANED after probing a NEW fixture. Therefore the test cannot detect a regression that returns success when cleanup is NOT_CONFIRMED; tests/fixtures/awop-05-10-c1-realtime-runner/index.ts:1043-1049,1098-1132,1135-1161 shows the distinct paths. It still detects the separate pre-initialization rejection and empty cleanup behavior, so D is not a claim that all assertions are inert.
- 報告（未検証）: tests/integration/awop-05-10-c1-realtime-runner.test.ts:227 — A: a spoofed distribution entrypoint error must not impersonate controlled exit; expects safe runtime error and cleaned snapshot.
- 報告（未検証）: No B or E assigned: no specific alternate was established to cover the same input boundary, observed result and fault, or to preserve real-boundary guarantees. No F assigned: compatibility and dynamic reachability were not established as obsolete. Counts are per declaration/registered case, not per assertion or loop iteration.

## Follow-up

- なし
