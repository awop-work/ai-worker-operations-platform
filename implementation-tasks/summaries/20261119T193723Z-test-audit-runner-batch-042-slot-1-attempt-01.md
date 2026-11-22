# test-audit-runner-batch-042 実行Summary

- Task: test-audit-runner-batch-042
- Worker: slot-1
- Attempt: 094a9f79-27a4-4500-a9b3-1032d0f1f528
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T19:37:23.116Z

## 実行結果

Read-only independent audit: 7 test declarations register 7 runtime test cases; no generated test registrations. Primary counts: A=6, U=1, B=C=D=E=F=0. These are static classifications, not execution results. Execution status and test value can overlap: inclusion in CI does not establish value or prove an actual run succeeded. Baseline ceec19caf5a86c11c8bd5c9709473338aa5586ae was supplied by the coordinator; the current checkout identity was not independently verified.

## 変更Path

- なし

## 検証

- Static inspection only: target test file, runtime implementation, test configuration, CI workflow, related test and requirements: Completed; no tests or implementation were executed, and no repository files were modified.

## Findings

- 報告（未検証）: tests/unit/awop-05-11-c2-runtime-configuration.test.ts:13 — U — “Task transport configuration uses bounded production defaults and accepts safe overrides”: checks both defaults (10000 ms HTTP, 1000 ms poll) and both overrides (2500, 75). These are observable configuration results, but inspected requirements do not establish whether the exact default values are essential contracts or whether another test detects the same boundary and fault. Despite the name, this case does not test the maximum bound.
- 報告（未検証）: tests/unit/awop-05-11-c2-runtime-configuration.test.ts:27 — A — “invalid Task transport configuration fails closed without echoing a value”: independently passes "0" for RUNNER_TASK_HTTP_TIMEOUT_MS and RUNNER_TASK_POLL_INTERVAL_MS and checks the key-specific error without echoing the input. This is one runtime test, not two generated cases. src/runtime/runtime-configuration.ts:29-43 and :46-61 show the validation and two distinct call paths.
- 報告（未検証）: tests/unit/awop-05-11-c2-runtime-configuration.test.ts:38 — A — “Runner CLI provider configuration is optional and limited to supported local CLIs”: checks absence, trimmed CODEX, and CLAUDE_CODE. This guards selection of the two supported local adapters and the disabled default; requirements/09-interface-and-artifacts.md:152-154 identifies both adapters and owner selection. It does not itself check rejection, which is the next case.
- 報告（未検証）: tests/unit/awop-05-11-c2-runtime-configuration.test.ts:50 — A — “invalid Runner CLI provider configuration fails closed without echoing the value”: checks exact failure shape and sanitized message for an unsupported provider. tests/unit/awop-05-10-r6-c3-runner-installation-cli.test.ts:153-166 also checks an invalid provider, but at the service-command/stderr boundary rather than the same direct result boundary, so it is not established as a B alternative.
- 報告（未検証）: tests/unit/awop-05-11-c2-runtime-configuration.test.ts:57 — A — “server origin preserves valid URLs and rejects invalid or sensitive parts”: checks normalized HTTPS origin, missing setting, and six invalid inputs: malformed URL, FTP, credentials, path, query, and fragment; every rejection has a fixed key-only diagnostic. One registered case executes a loop of assertions, not six separately registered tests. src/runtime/runtime-configuration.ts:82-103 shows the corresponding distinct checks.
- 報告（未検証）: tests/unit/awop-05-11-c2-runtime-configuration.test.ts:65 — A — “health returns safe configuration details without exposing the URL”: tests missing and credential-bearing URL failures and successful health status for a valid URL, at the health wrapper rather than the parser boundary (src/runtime/health.ts:8-14). Limitation: the success assertion checks only .ok and cannot detect a URL leaked elsewhere in a successful health value, despite the test name; this weakness does not make the other assertions ineffective.
- 報告（未検証）: tests/unit/awop-05-11-c2-runtime-configuration.test.ts:71 — A — “invalid task transport configuration stops service startup and preserves its safe diagnostic”: checks rejected bootstrap, runtime-configuration:unknown-error diagnostic, absence of the invalid value in diagnostics, and credential-store factory not called. The meaningful startup boundary differs from direct parsing; src/runtime/remote-cancel-production-host.ts:1847-1874 shows registration precedes configuration and credential factory setup follows it. The factory assertion checks only that injected factory was not invoked, not every possible credential access.
- 報告（未検証）: Dynamic expansion: no test(), test.each(), subtest, or other registration occurs inside either loop. The line 28 loop has two key parameters; the line 60 loop has six URL parameters, all executed inside their parent tests. Counts refer to declarations/runtime registrations, not individual assertions or loop iterations.
- 報告（未検証）: CI entry: tsconfig.test.json:3-8 includes tests/**/*.ts; package.json:15,21-23 compiles tests and includes .test-dist/tests/unit/*.test.js in the unit runner. .github/workflows/ci.yml:3-7,16-18,72-76 runs compile and compiled unit tests on pull requests and pushes to main, provided the self-hosted runner and prior steps succeed. No skip or conditional registration appears in the target file. Actual CI execution and outcome were not inspected.
- 報告（未検証）: No test was classified B or E without a matching alternate boundary, D without evidence of non-execution or wholly ineffective assertions, or F without evidence of obsolescence and compatibility analysis. No earlier audit classification was used.

## Follow-up

- なし
