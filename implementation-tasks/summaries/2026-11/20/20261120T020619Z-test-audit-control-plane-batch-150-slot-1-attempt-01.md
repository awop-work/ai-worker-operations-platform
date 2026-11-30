# test-audit-control-plane-batch-150 実行Summary

- Task: test-audit-control-plane-batch-150
- Worker: slot-1
- Attempt: dddc8e3f-27e6-4523-a2c5-7efbf6235726
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:06:19.483Z

## 実行結果

Static, independent audit: 7 test declarations, each registering one runtime test, with no loop-generated registrations. Primary counts: A=5, D=2, B=C=E=F=U=0. D is an execution-status classification, not a judgment that the underlying behavior lacks value. No tests were executed. The supplied starting status names commit 926772f, consistent with the coordinator’s baseline prefix; the current full HEAD and subsequent changes were not independently verified.

## 変更Path

- なし

## 検証

- Static inspection of target files, TypeScript build configuration, package scripts, CI workflow, compiled test discovery, relevant source and requirements: 7 declarations inspected; no test execution or external connection. Runtime counts are inferred from node:test registration, not measured.

## Findings

- 報告（未検証）: CI evidence: .github/workflows/ci.yml:33-39 runs npm run check with RUN_DATABASE_INTEGRATION=0; package.json:51-53 builds tests then runs test:run:regular. tsconfig.control-plane-tests.json:69-70 explicitly includes the safe-stop file, while the sibling claim file is not matched by the top-level tests/unit/awop-*.test.ts glob or explicitly included. The other repository build configurations also do not include it, and a repository reference search found no import of the claim file. scripts/quality/run-compiled-tests.ts:44-61,71-85,98-125 discovers compiled .test.js files; scripts/quality/database-gate-test-paths.ts:11-13,126-153 only excludes integration paths. Thus the five safe-stop cases are statically expected to run in regular CI, whereas the two claim cases are not built or discovered by the clean configured CI build. Stale local dist output could behave differently; no CI run was observed.
- 報告（未検証）: tests/unit/awop-09-22-c1/command-result-waiting-safe-stop.test.ts:86 — A: valid START FAILED/INTERRUPTED safe-stop result remains applicable after the one-version WAITING advance. Important recovery path; the assertion covers the applicability result, not actual persistence. The exception is implemented at src/control-server/persistence/command-outbox/command-result-waiting-safe-stop.ts:65-89.
- 報告（未検証）: tests/unit/awop-09-22-c1/command-result-waiting-safe-stop.test.ts:91 — A: asserts stale rejection and mismatch code for task version 3, STOP command, and an altered summary. Note the altered summary both sets started=false and omits summary.resultStatus, so this assertion does not isolate the started guard; both conditions are required by src/control-server/persistence/command-outbox/command-result-waiting-safe-stop.ts:57-62.
- 報告（未検証）: tests/unit/awop-09-22-c1/command-result-waiting-safe-stop.test.ts:125 — A: rejects a mismatched Queue snapshot even at matching Task version, and separately rejects the WAITING advance when execution is RUNNING. Both assert the state-version mismatch code; they protect different stale boundaries.
- 報告（未検証）: tests/unit/awop-09-22-c1/command-result-waiting-safe-stop.test.ts:155 — A: helper-level numerical boundary for the same stale-result exception: accepts base version, fallback expected version, and MAX_SAFE_INTEGER-1 to MAX_SAFE_INTEGER; rejects prior values [null, -1, 1.5, Number.MAX_SAFE_INTEGER, NaN] with expected version null and current values [null, -1, 1.5, Number.MAX_SAFE_INTEGER+1, "2"]. These loops execute assertions within one registered test, not ten generated tests. This direct helper coverage does not demonstrate all invalid values reach it through the full replay boundary.
- 報告（未検証）: tests/unit/awop-09-22-c1/command-result-waiting-safe-stop.test.ts:173 — A: one registered test loops through four altered safe-stop objects: SIGINT signal; unconfirmed reason; extra property; FAILED status. Each must return false, guarding exact stop evidence for the stale-result exception. The loop does not generate separate runtime tests.
- 報告（未検証）: tests/unit/awop-09-22-c1/control-command-claim.test.ts:92 — D, with potentially A value if restored to CI: authenticates a mocked principal and claims a RUNNER_CLI/CODEX receipt, asserting project/task repository lookup, parsed formal payload, schema version and recomputed payload digest. It exercises a public transport contract without a real database. requirements/09-interface-and-artifacts.md:115 requires CLI receipt through Runner and Control Server. This is not proved redundant by tests/unit/awop-05-11-c1-task-transport.test.ts:1246-1280, which tests WEB_SELF_RECEIPT provenance rather than the same RUNNER_CLI input.
- 報告（未検証）: tests/unit/awop-09-22-c1/control-command-claim.test.ts:133 — D, with potentially A value if restored to CI: asserts TASK_TRANSPORT_UNAVAILABLE when RUNNER_CLI receipt metadata includes an unexpected field. Despite the test name, this test does not separately exercise incomplete metadata. The WEB_SELF_RECEIPT cases at tests/unit/awop-05-11-c1-task-transport.test.ts:1269-1279 have a different source and do not establish an exact B alternative.
- 報告（未検証）: Execution and value overlap: primary D for the two claim cases records their missing configured CI execution, not obsolete behavior or an assertion failure. No B or E classification was assigned without a demonstrated matching alternative; no F classification was made because absence from CI alone does not prove an obsolete contract.

## Follow-up

- なし
