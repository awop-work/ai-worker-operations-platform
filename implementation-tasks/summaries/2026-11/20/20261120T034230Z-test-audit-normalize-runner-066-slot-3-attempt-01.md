# test-audit-normalize-runner-066 実行Summary

- Task: test-audit-normalize-runner-066
- Worker: slot-3
- Attempt: b099d689-efc2-4864-b93e-7707c1f92609
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-20T03:42:30.956Z

## 実行結果

Independent read-only reconciliation of accepted Runner batch 066. The original audit's 30 declarations and 32 static potential registrations are corroborated: declaration categories A=28, U=2; potential registrations A=30, U=2; B/C/D/E/F=0 in both counts. These are potential registrations, not observed executions. A denotes important observable contract or fault boundary; U denotes unresolved independent value. No category correction is established; specific evidentiary limitations are recorded below.

## 変更Path

- なし

## 検証

- Read-only inspection of accepted summary, target test and imports, directly relevant alternative tests, requirements, package selection and CI configuration: Completed; static evidence only. No test commands or external connections executed.

## Findings

- 報告（未検証）: Source of original categories: spec:implementation-tasks/summaries/2026-11/19/20261119T203318Z-test-audit-runner-batch-066-slot-1-attempt-01.md:12,26-58. All case references below are runner:tests/unit/initial-analysis/runner.test.ts; evidence describes assertions, not observed runtime outcomes.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:290 — original A; second journal write fails, STARTED persists and retry is RESULT_UNCERTAIN without reanalysis, unlike delivery-marker failure at :307.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:307 — original A; third write fails after send; retry reuses identical result and marks delivery, unlike failed result persistence at :290 or send failure at :606.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:323 — original U; synthetic duplicate plus returned finalized failure versus thrown forged error exercise distinct mapping/propagation with no analyzer or sends. runner:src/initial-analysis/runner.ts:885-894 implements that mapping; runner:tests/unit/awop-05-06-operation-journal.test.ts:98 tests a different input-validation boundary. Real reachability of this mocked combination and independent value remain unresolved.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:360 — original A; concurrent receives share one analysis and preserve binding scope and draft IDs; distinct from sequential replay at :379.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:379 — original A; completed binding after session change produces DUPLICATE with unchanged draft IDs and no reanalysis; :394 additionally reconstructs the runner.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:394 — original A; separate runner instance reads durable journal and replays graph/unresolved-call payload without reanalysis; restart differs from :379.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:418 — original A; sequential stale-session and changed-generation inputs reject without send or analysis; :844 instead rotates during active analysis.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:441 — original A; changed payload for same binding is rejected after initial success with no second analysis or send; differs from invalid digest prior to receipt at :994.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:454 — original A; malformed resolver and forged coded exception both yield BINDING_MISMATCH, redact the fixture path and replay without analysis. Two loop iterations, one registration.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:472 — original A; foreign project gives PROJECT_SCOPE_MISMATCH, no analysis and one nondraft result; distinct field and reason from :495 and :517.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:495 — original A; foreign repository gives REPOSITORY_MISMATCH, no analysis and one result.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:517 — original A; foreign runner gives RUNNER_MISMATCH, no analysis and one result.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:539 — original A; stale resolver binding ID gives BINDING_MISMATCH and one result; :986 changes accepted transport scope and rejects before sending.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:561 — original A; local Git remote is changed after setup and ingress safely stops without analysis or root disclosure. runner:tests/unit/initial-analysis/repository-binding.test.ts:244-288 changes registration input instead, so equivalence is not established.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:606 — original A; injected second send failure, then session rotation and durable retry without reanalysis. Test does not explicitly assert replay message equality or send count after retry; :307 explicitly compares the result.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:628 — original A; rotation during blocked analyzer fences old-session send; retry returns RESULT_UNCERTAIN without reanalysis and sends under new session, unlike completed replay at :379.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:679 — original A; incremental analyzer mode/scope is rejected as ANALYSIS_FAILED at initial Draft boundary with one send; distinct from Git-reader failures at :724.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:706 — original A; staged progress sequence and binding/session/generation identity are asserted; duplicate causes no extra progress or analysis.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:724 — original A; one test iterates valid different SHA, forged coded throw, asynchronous throw, non-string and malformed SHA; only the first gives BASE_COMMIT_MISMATCH, all send one safe result without fixture error text. Distinct injected inputs but not five registrations.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:749 — original A, session registration; blocked Git mismatch after rotation is fenced, then mismatch replays safely. The generation branch below behaves differently despite the shared test title.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:749 — original A, generation registration; blocked Git mismatch is fenced and subsequent receipt rejects with journal unavailable, no sends; unlike session branch, it does not replay the recorded mismatch.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:777 — original A; analyzer exception gives FAILED progress with ANALYSIS_FAILED and omits sensitive fixture text; :724 checks safe result for Git reader faults instead.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:801 — original A; fake clock checks 10-second heartbeat threshold, failed-report identical retry, later sequence and timer cleanup. :936 tests initial report instead.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:844 — original A, session registration; active analysis after session change sends no result and no further progress across clock advances.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:844 — original A, generation registration; analogous active-analysis progress fencing under a changed restore generation; distinct identity input from session.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:871 — original U; blocked heartbeat remains single-flight (maximum active one) and publishing follows release. :947 instead starts with an indefinitely stalled sender, requires abort and eventual completion. These inputs differ, but whether :871 has independently required contract value remains unresolved.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:908 — original A; expired input stops before analysis or progress. The test does not assert the specific reason or absence of result sends.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:919 — original A; first draft send failure produces FAILED progress with RESULT_UNCERTAIN after publishing, one analyzer invocation; :606 injects failure on second send and tests later replay.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:936 — original A; first progress failure retries identical report and proceeds without restarting analysis; initial stage differs from :801 timed heartbeat.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:947 — original A; unresponsive progress sender is aborted, does not multiply sends, and does not prevent received result or later cleanup; failure mode differs from temporarily slow request at :871.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:986 — original A; wrong binding in accepted scope is denied before analysis or sends; unlike :539 resolver mismatch which returns a safe result.
- 報告（未検証）: runner:tests/unit/initial-analysis/runner.test.ts:994 — original A; forged digest is rejected before analysis, sends or journal receipt, with empty journal; unlike :441 validly digested changed payload after first receipt.
- 報告（未検証）: Registration accounting: runner:tests/unit/initial-analysis/runner.test.ts:748-775 and :843-869 each contain one declaration expanded over two values; other 28 declarations contribute one potential registration each. Loops at :324, :455 and :734 and sequential assertions at :418 are internal scenarios, not separately registered tests; earlier failure can prevent later scenarios. No conditional skip is present in the target. Potential assumes successful module load and test registration.
- 報告（未検証）: Import and selection: runner:tests/unit/initial-analysis/runner.test.ts:1-26 imports node:test, the journal assertion helper, protocol, runner ingress, journal and analyzer; runner:tests/unit/journal-outcome-assertions.ts:1-13 only defines assertions and registers no tests. Search of runner:tests found no direct import of the target test module. This does not establish behavior of every transitive dependency or installed protocol version.
- 報告（未検証）: CI: runner:tsconfig.test.json:3-8 includes tests/**/*.ts; runner:package.json:15-16,21-23 compiles then the unit glob selects the target's compiled path; runner:.github/workflows/ci.yml:3-7,72-76 runs those steps on PR and main push, contingent on earlier steps and job availability. No execution or pass is inferred. Requirements supporting distinctions include spec:requirements/08-maps.md:74,132-142,219 for fixed commit, repository scope, read-only delegation and Draft boundaries.
- 報告（未検証）: Limitations: static snapshot only, no independently checked live Git HEAD or working-tree state, no test execution or CI results; no exhaustive repository-wide equivalence proof. Original classification A is supported by asserted boundaries, not an assertion that each test is globally unique or that every assertion is formally mandated.

## Follow-up

- なし
