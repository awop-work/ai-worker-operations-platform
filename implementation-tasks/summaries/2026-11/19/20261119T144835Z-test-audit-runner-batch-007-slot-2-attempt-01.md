# test-audit-runner-batch-007 実行Summary

- Task: test-audit-runner-batch-007
- Worker: slot-2
- Attempt: 1cbeb4f2-9106-477a-8545-1375ca4dc42e
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-19T14:48:35.510Z

## 実行結果

Read-only independent audit of 41 test declarations in tests/integration/awop-05-11-c6-vm-task-boundary.test.ts. Provisional primary counts: A=37, B=0, C=0, D=0, E=0, F=0, U=4. Registration ranges from 37 to 41 runtime tests, depending on four independently gated declarations; there are no loop-generated test registrations. Results are partial because a repository-wide comparison sufficient to establish uniqueness or identify every equivalent alternative was not completed. No tests were executed.

## 変更Path

- なし

## 検証

- Static inspection only: target test file, package.json, .github/workflows/ci.yml and R8/R9/R11 formal tickets: Completed; no test execution or external connection. Conditional registration and mixed assertion limitations are reported above.

## Findings

- 報告（未検証）: Evidence and execution: package.json:15-16,21-23 collects this file only in the integration suite; .github/workflows/ci.yml:72-95 compiles and runs that suite on self-hosted macOS ARM64 and requires zero reported skips. The workflow does not set the four real-guest gate variables. Conditional tests are not registered when their environment predicates are false, so do not appear as skips. An inherited self-hosted environment is not ruled out: absence in ordinary CI is likely, not proof the conditions can never be met. Execution status and test value overlap; gated tests can be valuable even when not registered.
- 報告（未検証）: Baseline: supplied startup snapshot identifies ceec19c, consistent with the coordinator's ceec19caf5a86c11c8bd5c9709473338aa5586ae; no later change was observed in the inspected evidence, but current HEAD/diff was not independently verified.
- 報告（未検証）: Contract context: implementation-tasks/05-local-runner/tickets/AWOP-05-11-C6-R8-virtual-machine-boundary-feasibility.md:24-43 requires real three-level isolation, cleanup, and fail-closed evidence; AWOP-05-11-C6-R9-vm-guest-task-control.md:24-44 requires authenticated control, forgery rejection and cleanup; AWOP-05-11-C6-R11-vm-resource-boundary-evidence.md:89-96 requires per-resource classification and explicit policy environment checks. A classifications below identify apparent important contract coverage, not a completed proof of global uniqueness.
- 報告（未検証）: All following locations are in tests/integration/awop-05-11-c6-vm-task-boundary.test.ts. :118 A — Guest-wide resource baseline/over-limit/cleanup projects four APPLIED classifications while retaining blocker and disabled production.
- 報告（未検証）:  :157 A — completed over-limit, zero setting and unmeasured outcomes remain distinct; verifies reason and fail-closed state.
- 報告（未検証）:  :183 A — authenticated CPU, memory, file descriptor and execution-time observations produce distinct reasons and projected results.
- 報告（未検証）:  :276 A — process-scoped memory evidence cannot be promoted to Guest-wide enforcement; checks unavailable reason and blocker.
- 報告（未検証）:  :341 A — unmeasured, malformed and unresolved share-release evidence fail closed; multiple assertions cover separate faults.
- 報告（未検証）:  :382 A — one registered test loops over cpu, memory, fileDescriptor, executionTime, requiring selected APPLIED and all others NOT_MEASURED.
- 報告（未検証）:  :415 A — mocked selected memory probe must run baseline then over-limit and leave other resources unmeasured; observes contract outcome as well as call sequence.
- 報告（未検証）:  :457 A — one test loops over rejected baseline and unresolved share-release; neither permits starting over-limit, and output diagnostics differ.
- 報告（未検証）:  :525 A — unauthenticated memory result remains unmeasured with authentication reason, not falsely attributed to unavailable VM limit.
- 報告（未検証）:  :550 A — Host diagnostic projects allowlisted phase, reasons and lifecycle while dropping unsafe values.
- 報告（未検証）:  :586 A — checks syntax and resource workload/agent source for fixed baseline/over-limit, monitoring and no self-imposed FD limit; R11 ticket:39-51 explicitly distinguishes self-limiting workload from real enforcement. Source-pattern checks are not proof that the resource limits actually work.
- 報告（未検証）:  :615 A — source-level checks of policy propagation after env -i, resource-specific FD launch and sanitized environment; R11 ticket:89-92 explicitly calls for this local check. It is sensitive to equivalent refactoring.
- 報告（未検証）:  :668 A — resource requests preserve fixed command, parameters and baseline/timeout values through the R9 plan.
- 報告（未検証）:  :687 A — missing real-gate switch, missing resource and invalid all selector all fail closed without real Guest start.
- 報告（未検証）:  :727 A — R8 unmeasured result preserves disabled production, unavailable boundary, per-level unknowns and cleanup/resource states.
- 報告（未検証）:  :756 A — projected real-Guest observations do not become production capability or unmeasured ADR gate successes.
- 報告（未検証）:  :820 A — malformed Host evidence with extraneous field becomes safe blocker.
- 報告（未検証）:  :834 A — mount failure retains distinct VM-start, Guest-boot, mount and cleanup outcomes.
- 報告（未検証）:  :867 A — confirmed boot remains distinct from failed console marker and production remains blocked.
- 報告（未検証）:  :936 A — blocked Guest exit preserves independently measured three-level evidence and console failure.
- 報告（未検証）:  :1008 A — absent boot/console signals remain unmeasured despite VM start; Guest exit blocker retained.
- 報告（未検証）:  :1033 A — diagnostic projection distinguishes no signal, mount failure and console-path failure in one test.
- 報告（未検証）:  :1104 A — timeout phase cases differentiate AppKit/view stall, pending start/stop, confirmed stop and forced-stop cleanup.
- 報告（未検証）:  :1194 A — startup diagnostic requires its own explicit gate and fails closed when absent.
- 報告（未検証）:  :1215 A — macOS-only bundle validator rejects missing hardware model and invalid marker, accepting complete synthetic bundle. On non-Darwin context.skip is called; workflow targets macOS.
- 報告（未検証）:  :1246 A — validates exact activation and invalid fixture ID; no-gate branch is conditional on the R8 real-gate environment variable.
- 報告（未検証）:  :1280 A — compiles real Swift macOS frameworks, checks fixed VM configuration and AppKit finalization output/phase order without a Guest. Expensive, but not E without a matching unit alternative preserving these real boundaries.
- 報告（未検証）:  :1442 A — compiled and ad-hoc signed R9 helper tests virtualization support/configuration and R8 comparison; absent Guest bundle or unsupported Host intentionally yields NOT_MEASURED, so full configuration validation is conditional.
- 報告（未検証）:  :1557 A — emitted fixture loader must resolve seven nonempty setup assets; ticket R9:66-68 records the emitted-asset failure boundary.
- 報告（未検証）:  :1574 A — real temporary Git worktree contains and tracks strict-validator marker and three fixed commands, with no request file.
- 報告（未検証）:  :1610 A — compiled Host helper checks authenticated result classification and preflight cases for worktree mode, control mode/location, request permissions, malformed JSON and mismatched request fields; safe projected outputs and no VM start asserted. macOS-only.
- 報告（未検証）:  :1803 A — real shell and synthetic worktree check argv tabs, readable/writable sibling-control rejection, three process-level markers, forged request/result rejection and preserved host request.
- 報告（未検証）:  :1889 A — result classifier covers normal, nonzero, rejected, timeout, cancel, unstopped process tree, missing, malformed, stale run ID, wrong nonce and unknown classification; also checks request planning, Host projection and disabled gate.
- 報告（未検証）:  :2027 A — authenticated exit allowlist checks 0,17,80,81,82,83,86, other, invalid range, nonce/run-ID mismatch, extra field, unknown classification and missing result.
- 報告（未検証）:  :2073 A — compiled macOS Guest Agent self-tests request parsing, resource monitoring, FD limit and bounded synthetic process-group termination; real process boundary is not equivalent to a pure classifier.
- 報告（未検証）:  :2180 U — source-pattern/lint checks cover socket-only Host/Guest control, sanitized process launch and three-level forgery script, but mix security boundary checks with implementation spelling; insufficient comparison to separate essential assertions from low-value C or duplicate B.
- 報告（未検証）:  :2238 U — source-pattern/lint checks trace entitlement, VM network/share configuration, LaunchDaemon, markers, shutdown and ordering; mixed safety and private spelling assertions need decomposition before classification.
- 報告（未検証）:  :2341 U — gated startup-screen diagnostic checks diagnostic measurement, observation instruction, blocker and safe values, but does not assert specific Guest startup signals despite its name. Gate AWOP_C6_R8_RUN_APPROVED_STARTUP_DIAGNOSTIC=1; screen observation is manual. Insufficient evidence this test alone detects a meaningful startup fault; do not classify D merely because normal CI may not register it.
- 報告（未検証）:  :2370 A — gated real Guest tests Task/child/grandchild worktree, host file/credential and network isolation, cleanup and disabled production. Gate AWOP_C6_R8_RUN_APPROVED_REAL_GATES=1 and startup-diagnostic gate !=1; requires prepared R8 Guest bundle. Real isolation is not shown equivalent to unit projections.
- 報告（未検証）:  :2414 A — gated real authenticated Guest control and cleanup, one scenario per run: normal, nonzero, start-rejected, timeout, cancel; unknown or unset scenario defaults to normal. Gate AWOP_C6_R9_RUN_APPROVED_REAL_GATES=1 and Guest bundle required. Other scenarios require separate invocations, not separate registrations.
- 報告（未検証）:  :2477 U — gated selected real resource probe asserts REAL_GUEST, blocker, disabled production, other resources unmeasured and safe output, but does not assert selected resource APPLIED, over-limit termination, or cleanup PASS; a run can pass with failed selected-resource enforcement. Diagnostics expose results for external review. Gate AWOP_C6_R11_RUN_APPROVED_REAL_GATES=1 and explicit Guest bundle and one resource required.
- 報告（未検証）: Registration detail: 37 unconditional declarations plus four conditional declarations = 41 static declarations and 37–41 registered cases. R8 startup and R8 real-boundary cases are mutually exclusive, so actual maximum is 40, not 41; normal ungated count is 37. R9 and R11 each register one case irrespective of selected parameter. No test() occurs inside the input-iteration loops.
- 報告（未検証）: Internal loop expansion is not runtime registration: :382 resources cpu/memory/fileDescriptor/executionTime; :457 rejected baseline and failed share release; :687 missing and all resource; :1889 eleven result messages; :2027 fifteen exit-code/authentication messages; :1610 seven preflight mutations; :1803 task/child/grandchild; :2370 each R8 level. Assertions within each case may overlap, but a matching input, observed boundary and fault was not established for B or E. No F conclusion was made without dynamic-reference and compatibility proof.

## Follow-up

- Compare each provisional A and each mixed U against specific alternate tests and their exact observed boundary/fault; then finalize uniqueness and B/E decisions.
- Determine actual CI host environment and whether approved Guest gates are ever set; separately decide whether gated diagnostics need stronger assertions or deliberate manual evidence review.
- Verify current HEAD and working-tree diff against ceec19caf5a86c11c8bd5c9709473338aa5586ae if baseline identity must be independently established.
