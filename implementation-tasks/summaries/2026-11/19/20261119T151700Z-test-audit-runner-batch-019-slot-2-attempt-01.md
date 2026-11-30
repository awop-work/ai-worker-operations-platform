# test-audit-runner-batch-019 実行Summary

- Task: test-audit-runner-batch-019
- Worker: slot-2
- Attempt: 47302588-cf37-48ca-b6e6-874c138b8db8
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T15:17:00.189Z

## 実行結果

Static independent audit: 12 test declarations register 12 runtime test cases; no loop dynamically registers tests. Primary counts: A=12, B=0, C=0, D=0, E=0, F=0, U=0. A denotes a distinct important contract or failure scenario in the inspected evidence, not proof that no alternative exists anywhere in the repository. No tests were executed. CI execution and test value are separate dimensions and can overlap; none of these cases has evidence supporting D.

## 変更Path

- なし

## 検証

- Static inspection of target, src/runtime/cli.ts, package.json, tsconfig.test.json, CI workflow and relevant requirement; searched related test references: Completed; no test execution or external connection. Runtime case count inferred from node:test declarations, not measured.

## Findings

- 報告（未検証）: CI: .github/workflows/ci.yml:72-76 compiles and runs unit tests; package.json:21-22 includes .test-dist/tests/unit/*.test.js, and tsconfig.test.json:2-8 includes the target. Execution depends on CI reaching those steps and a suitable runner/dependencies; actual execution was not observed. The target contains no skip or conditional test registration.
- 報告（未検証）: Baseline: supplied initial git status identifies HEAD as ceec19c, consistent with the prefix of the specified ceec19caf5a86c11c8bd5c9709473338aa5586ae. Full HEAD and subsequent changes were not independently verified.
- 報告（未検証）: tests/unit/awop-05-02-cli.test.ts:44 — A — register accepts only the Server URL and Pairing Code flags: successful parsing checks register kind, canonical trailing-slash removal and exact request fields. The test name overstates rejection: this case only checks valid input. Registration is an important flow (spec requirements/05-local-runner.md:40-46); parse boundary src/runtime/cli.ts:747-780.
- 報告（未検証）: tests/unit/awop-05-02-cli.test.ts:62 — A — reauthenticate accepts the same safe Pairing Code surface: checks distinct reauthenticate kind, canonical origin and exact pairing request. Distinct command dispatch is observable at src/runtime/cli.ts:823-834.
- 報告（未検証）: tests/unit/awop-05-02-cli.test.ts:80 — A — register rejects unknown or sensitive-looking arguments without echoing them: extra owner flag/value throws generic input error without the supplied value. The specific input has too many arguments and is rejected on argument count (src/runtime/cli.ts:750-751), so it does not independently prove unknown-flag rejection at valid length.
- 報告（未検証）: tests/unit/awop-05-02-cli.test.ts:100 — A — register rejects URL credentials, paths, queries, fragments, and invalid codes: one test loops over URL credentials, path, query and whitespace-containing pairing code, asserting exact generic errors. Despite the name, no fragment input is present. The four iterations are assertions within one runtime test, not four registered cases.
- 報告（未検証）: tests/unit/awop-05-02-cli.test.ts:114 — A — status and unregister have no client-selected identity arguments: checks both no-argument parse results; rejects status with runner-id, unregister with owner and unknown command. Rejections assert throws only, not error type or text; supports identity boundary src/runtime/cli.ts:727-748.
- 報告（未検証）: tests/unit/awop-05-02-cli.test.ts:126 — A — successful register prints only the server binding result and invokes once: checks exact request, one invocation, exit zero, exact JSON including restoreGeneration, and empty stderr. This covers CLI output and operation boundary, not actual registration or network behavior.
- 報告（未検証）: tests/unit/awop-05-02-cli.test.ts:164 — A — registration failure fails once without retrying or exposing Pairing data: injected operation throws the pairing value; verifies one call, failure exit, empty stdout, exact generic stderr and absence of the value. One-time pairing context: spec requirements/05-local-runner.md:44; CLI catch/no retry: src/runtime/cli.ts:797-820,927-929.
- 報告（未検証）: tests/unit/awop-05-02-cli.test.ts:186 — A — thrown error data cannot forge pairing rejection: thrown Error bears a rejection-like code and pairing value; checks generic failure and empty stdout. Unlike line 164, this exercises an attacker-controlled error code, though neither proves behavior of other error shapes.
- 報告（未検証）: tests/unit/awop-05-02-cli.test.ts:199 — A — status and unregister return safe logical contracts: checks successful registered status exit and a status substring, plus exact unregistered JSON and zero exit. Status assertion does not verify every field, absence of extra data, or stderr; injected unregister is not the production unregister implementation (src/runtime/cli.ts:166-168).
- 報告（未検証）: tests/unit/awop-05-02-cli.test.ts:222 — A — invalid CLI input uses usage exit code and never calls an operation: missing pairing flag must yield usage code, no register call, no stdout and exact safe stderr, validating dispatch short-circuit src/runtime/cli.ts:803-809.
- 報告（未検証）: tests/unit/awop-05-02-cli.test.ts:243 — A — task option parsing rejects malformed pairs and values before any operation: one registered test iterates receive/CODEX, resume/CLAUDE_CODE, list/CODEX and answer, checking frozen parsed objects; for each, duplicate flag, unknown flag, missing last value, extra argument and malformed first identifier are rejected at parser and CLI boundaries with no operations called. Separately checks OTHER client for first three, seven invalid choices (empty, blank, leading/trailing whitespace, newline, DEL, 1025 characters), valid 1024 characters, missing resume predecessor and forbidden receive predecessor. 20 malformed command iterations plus 3 client and 7 choice inputs are not generated test cases. Some parse boundaries overlap tests/unit/awop-09-22-c2-runner-cli-claim.test.ts:162-186 and tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts:181-196, but those citations alone do not establish equivalence for the combined runRunnerCli/no-operation assertions, so B is not assigned.
- 報告（未検証）: tests/unit/awop-05-02-cli.test.ts:297 — A — registration, status and unregistration reject each invalid result field: one registered test loops over six registration result mutations (status, runner ID, owner ID, origin path, negative generation, extra field), five status mutations (status, runner ID, owner ID, origin path, extra field), and three unregister results (registered, extra field, null). Every iteration checks failure exit, empty stdout and expected safe stderr, covering distinct externally observable result sanitization in src/runtime/cli.ts:295-425,812-820,907-929. These 14 inputs are not separately registered test cases.
- 報告（未検証）: No B or E classification is asserted without a verified same-boundary alternate; no obsolete or unreachable behavior has been established for F. Per-test A classifications are based on the observed important behavior and inspected related evidence; comprehensive uniqueness across all possible dynamic references was not established.

## Follow-up

- なし
