# test-audit-runner-batch-027 実行Summary

- Task: test-audit-runner-batch-027
- Worker: slot-2
- Attempt: ecda0388-fd30-4268-81b8-5cee40c46578
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T15:34:09.336Z

## 実行結果

Independent static audit: 21 test declarations, 21 expected registered runtime tests, all primary category A. No dynamic test registrations: the loops in two tests expand assertions within a single registered test each. No tests were executed and no files were changed.

## 変更Path

- なし

## 検証

- Static inspection only; no test execution: Reviewed target declarations, loop bodies, CI/package collection, relevant requirements, and selected alternative test boundaries. Runtime outcomes and actual CI execution remain unverified.

## Findings

- 報告（未検証）: Scope and evidence: runner/tests/unit/awop-05-04-launchagent.test.ts:123-668 was read in full. The requirement for login launch, user-scoped installation, safe version switching and uninstall is in spec/requirements/05-local-runner.md:52-70. Classification concerns the behavior actually asserted, not everything suggested by a test title.
- 報告（未検証）: runner/tests/unit/awop-05-04-launchagent.test.ts:123 — A: plist login and crash recovery settings. Asserts plist version, associated bundle, executable and argument, RunAtLoad, KeepAlive, throttle and Aqua session; detects changes to the launch configuration contract.
- 報告（未検証）: runner/tests/unit/awop-05-04-launchagent.test.ts:147 — A: legacy plist without bundle association. Asserts legacy parsing supplies the canonical bundle association and label. Despite the title, it does not rewrite the plist or assert canonicalization on disk; the separate lifecycle test at line 237 verifies updating the executable, not this parser result.
- 報告（未検証）: runner/tests/unit/awop-05-04-launchagent.test.ts:163 — A: different associated bundle identifier rejected with sanitized invalid-plist error; protects recognition of owned service configuration.
- 報告（未検証）: runner/tests/unit/awop-05-04-launchagent.test.ts:175 — A: relative executable configuration rejected with a generic error rather than exposing the supplied path; validates input and error confidentiality.
- 報告（未検証）: runner/tests/unit/awop-05-04-launchagent.test.ts:183 — A: one registered test iterates four malformed inputs: non-plist text, out-of-range numeric XML entity, incomplete false-KeepAlive plist, and otherwise populated plist with unexpected key. Each must throw the generic invalid-plist error without echoing the input. A failure stops later iterations, so four independently reported tests are not registered.
- 報告（未検証）: runner/tests/unit/awop-05-04-launchagent.test.ts:199 — A: registration of verified current version returns status and settings, writes a plist pointing at current executable, bootstraps the user's GUI domain without sudo/system, and inspect returns registered state.
- 報告（未検証）: runner/tests/unit/awop-05-04-launchagent.test.ts:237 — A: legacy plist lifecycle updates legacy executable to app executable, rejects an unrelated executable without bootout or file replacement, and unregisters the recognized legacy configuration using the user's label. Multiple distinct compatibility and ownership assertions.
- 報告（未検証）: runner/tests/unit/awop-05-04-launchagent.test.ts:294 — A: after switching current from version 1.0.0 to 2.0.0, registration uses the current executable, inspection reports version 2.0.0, and there are two launchctl calls. It does not assert rejection of a mismatched version despite its title.
- 報告（未検証）: runner/tests/unit/awop-05-04-launchagent.test.ts:317 — A: missing current executable rejects registration with a specific error before launchctl is called.
- 報告（未検証）: runner/tests/unit/awop-05-04-launchagent.test.ts:332 — A: injected realpath failure is safely classified differently for registration and inspection and prevents launchctl calls; protects failure classification and private-path non-disclosure.
- 報告（未検証）: runner/tests/unit/awop-05-04-launchagent.test.ts:355 — A: invalid existing plist is rejected, remains byte-for-byte unchanged, and triggers no launchctl operation; protects ownership and preservation.
- 報告（未検証）: runner/tests/unit/awop-05-04-launchagent.test.ts:377 — A: bootstrap nonzero exit after an existing valid plist is replaced causes a generic service-control error and restoration of prior plist; also verifies the bootstrap target.
- 報告（未検証）: runner/tests/unit/awop-05-04-launchagent.test.ts:407 — A: bootstrap failure on first registration removes the newly written plist and reports service-control failure, unlike the pre-existing-plist restoration case.
- 報告（未検証）: runner/tests/unit/awop-05-04-launchagent.test.ts:427 — A: thrown launchctl exception is sanitized as unavailable and prior plist is restored; this tests a thrown exception rather than the nonzero result at line 377.
- 報告（未検証）: runner/tests/unit/awop-05-04-launchagent.test.ts:446 — A: unregister boots out only the current user's label, removes plist, returns unregistered result, and inspection reflects unregistered state.
- 報告（未検証）: runner/tests/unit/awop-05-04-launchagent.test.ts:473 — A: both nonzero exit and thrown launchctl exception during unregister preserve the existing plist and produce their respective sanitized errors.
- 報告（未検証）: runner/tests/unit/awop-05-04-launchagent.test.ts:495 — A: root user ID and an install root outside home are both rejected as outside the current-user session.
- 報告（未検証）: runner/tests/unit/awop-05-04-launchagent.test.ts:518 — A: a LaunchAgents path escaping home through a symlink is rejected before launchctl, covering a filesystem boundary not equivalent to the lexical path check at line 495.
- 報告（未検証）: runner/tests/unit/awop-05-04-launchagent.test.ts:553 — A: real child process plus simulated launchctl: timeout retains captured PID after job unload, retry avoids a second bootout, later waits for process exit, registers and removes stopping marker. It exercises actual process-exit waiting, not a real launchd boundary.
- 報告（未検証）: runner/tests/unit/awop-05-04-launchagent.test.ts:595 — A: one registered test iterates nine scenarios: stopped, waiting, spawn-scheduled, spawn-scheduled-still-loaded, unknown, unknown-state, malformed, lost-bootout, still-loaded. Successful stopped/waiting/spawn-scheduled scenarios unregister then bootstrap; others reject before bootstrap. Additional assertions prohibit bootout for unknown, unknown-state, malformed and stopped, and check exact command sequence for both spawn-scheduled variants. A failed iteration prevents later ones from running; the cases are not individually registered. The lost-bootout assertion establishes rejection/no bootstrap, not a complete subsequent recovery sequence.
- 報告（未検証）: runner/tests/unit/awop-05-04-launchagent.test.ts:637 — A: injected second rename failure during restoration after bootstrap failure reports file-operation failure, leaves changed plist, removes temporary files, and records bootstrap. The rename counter is implementation-coupled but is combined with externally observable failure and cleanup assertions.
- 報告（未検証）: Execution and counts: package.json:15,21-23 and tsconfig.test.json:3-8 compile this unit file and include it in the unit glob; .github/workflows/ci.yml:16-18,72-76 runs compiled unit tests on self-hosted macOS ARM64 when preceding CI steps succeed. No test-level skip or platform gate appears in the target. This is configured execution, not evidence of a successful CI run. Execution status and value are independent and can overlap: even an unexecuted case may be valuable, and D requires evidence of permanently unmet conditions or ineffective assertions, neither established here.
- 報告（未検証）: Category counts for both 21 source declarations and 21 expected runtime registrations: A=21, B=0, C=0, D=0, E=0, F=0, U=0. No B/E recommendation is made without a same-boundary, same-fault and same-result alternative. tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:90-105 uses host-port fakes, while tests/integration/awop-05-10-c1-macos-installation.test.ts:222-254 exercises fixture-specific collision and lost-response behavior; neither establishes full duplication of the classified assertions. A describes the primary observed value, not proof that no unexamined alternate exists anywhere.
- 報告（未検証）: Baseline: the supplied initial git snapshot identifies ceec19c as the latest commit, consistent with the coordinator's ceec19caf5a86c11c8bd5c9709473338aa5586ae baseline; current HEAD and working-tree state were not independently checked. No evidence of later changes was observed. Earlier audit classifications were not consulted.

## Follow-up

- なし
