# test-audit-runner-batch-070 実行Summary

- Task: test-audit-runner-batch-070
- Worker: slot-1
- Attempt: c1aedcb8-711f-4b9d-8747-af3dc3d5826a
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T20:40:35.993Z

## 実行結果

Read-only independent audit: 17 static test declarations register 27 runtime cases: A=24, U=3, B/C/D/E/F=0. By declaration, A=14 and U=3; the generated declaration contributes 11 A cases. Classification is based on static inspection, not test execution. Value and execution status overlap: the signed macOS case is valuable A even when its opt-in condition causes a skip. No proof was found that its condition is never met, so D is not justified. The supplied starting Git snapshot identifies ceec19c, consistent with the requested baseline; the full current commit and subsequent changes were not independently verified.

## 変更Path

- なし

## 検証

- Static inspection of declared files, package.json, tsconfig.test.json, CI workflow, related tests and scoped requirements: Completed; no tests or commands executed. Current full Git identity and runtime results not independently verified.

## Findings

- 報告（未検証）: Execution: package.json:15,21-23 and tsconfig.test.json:3-8 compile and collect these unit files; .github/workflows/ci.yml:17-19,72-76 runs the compiled unit suite on self-hosted macOS ARM64. Actual run results and inherited runner environment are unknown. Unit skip counts are not explicitly gated by the integration-only check at .github/workflows/ci.yml:78-95. The GUI and first removal cases skip outside Darwin; the signed case additionally requires AWOP_RUNNER_SIGNED_FIXTURE_APP (tests/unit/runner-app-removal.test.ts:205-210), which CI does not explicitly set. This is not proof it is never inherited or supplied elsewhere.
- 報告（未検証）: Requirement context: requirements/03-request-contract.md:86-90 specifies safe evidence/current Map, permissions and current-version validation; requirements/05-local-runner.md:66-70 covers installation and uninstall, retry, and protecting user repositories and credentials. These support prioritizing scope checks and native removal safeguards.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:62 — A: A-only draft succeeds, preserves assessments/counterfactual and omits context from output. Related installed-provider test at tests/unit/request-intake-conversation.test.ts:238-268 exercises a different host delivery boundary; it is not established as a B-equivalent direct parser replacement.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:69 — A: accepts A+B change-required draft with separate supported paths and criterion indexes and preserves exact decision.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:84 — A: accepts explicit NO_CHANGE on unrelated B and keeps only A impact.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:92 — A: one registered case internally iterates two parameters, missing B Map (null version, no nodes) and truncated B Map (no nodes), checking successful clarification without assessments; these are not two runtime tests.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:101 — A: a supplied directory node supports a new child path, with exact requested scope and decision preserved.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:125-128 — 11 separately registered A cases, each asserts the parser throws rather than returning a repaired draft. Parameters and evidence follow; assert.throws does not verify a particular error reason.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:112,126 — A: reference-only B added to targets is rejected; prevents expanding authorized target repositories.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:113,126 — A: missing candidate assessment rejected; detects incomplete candidate coverage.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:114,126 — A: uncertain candidate rejected rather than producing a draft.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:115,126 — A: fabricated Node ID rejected against supplied Map.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:116,126 — A: stale assessment Map version rejected.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:117-118,126 — A: required path unrelated to the cited Node rejected.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:119,126 — A: approval scope differing from required change rejected.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:120,126 — A: absent counterfactual rejected.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:121,126 — A: missing unmet acceptance criterion rejected.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:122,126 — A: nonexistent acceptance criterion index rejected.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:123,126 — A: reference-only candidate claiming required changes rejected.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:131 — A: a draft targeting a repository with missing Map/version is rejected.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:136 — A: Claude structured envelope success preserves decision, foreign operation identity throws, and stale Map in string result throws; these are three assertions within one case.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:148 — A: one case internally iterates versions 1 and 2, accepting historical drafts without inventing assessments; compatibility is explicitly exercised, so F is inappropriate.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:162 — U: six literal prompt regexes address old contexts, counterfactual minimality, uncertain candidates, scanning and fabricated references; exact prose matches are brittle and do not demonstrate model compliance. Whether each literal is a necessary user-visible contract rather than implementation wording is unestablished.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:171 — U: four literal prompt regexes address approval ceiling, investigation, Explore and CONTINUE. Their behavioral importance is plausible, but literal phrasing alone cannot establish compliance or uniqueness.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:178 — A: a truncated Map-backed member-table draft succeeds with unknown storage represented as risk, no invented data-file scope, and exact scope retained; exercises an important approval boundary rather than AI semantic quality.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:203 — A: legacy public Decision without impact analysis remains readable while both provider draft and full provider result are rejected by new producer parser; distinguishes compatibility from new-output requirements.
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:214 — U: four literal prompt regexes require same-response impact analysis, bounds, unchanged contract scope and no separate call. Text matching does not establish the stated runtime behavior, and uniqueness as a contract is unresolved.
- 報告（未検証）: tests/unit/runner-ai-agent-ui.test.ts:44 — A, Darwin-only: real AppKit harness compiles and interacts with a sheet, checks enabled/disabled controls during saving, close and messages, and observes status then Claude provider set command via fixture. Real UI wiring is not shown to have a same-boundary stable alternative; the ordered external command assertion is only one component.
- 報告（未検証）: tests/unit/runner-app-removal.test.ts:177 — A, Darwin-only: one comprehensive native case covers cancel, signature rejection, local-removal failure, disabled controls, partial Trash failure, retry after runtime self-deletion, idempotency, reopen, kept files, symlink/plist/bundle/signature preflight, replacement inode and signature recheck; real Security rejects unsigned bundles. Internal loops over six unsafe candidates and three preserved locations are assertions, not separate registered tests.
- 報告（未検証）: tests/unit/runner-app-removal.test.ts:208 — A, Darwin and signed-fixture opt-in: compiles native harness and tests real signature validation, tampering rejection, real macOS Trash on disposable copies, preservation of other copies, and repeat uninstall. The synthetic previous case does not prove valid distributor signatures or actual Trash behavior; E is therefore unsupported.
- 報告（未検証）: No B/E classification was assigned without a specific alternative matching input boundary, observable result and fault; no C/F classification was assumed from names alone. The synthetic provider cases test parser contract handling, not AI semantic quality (tests/unit/request-intake-scope-assessment.test.ts:61).

## Follow-up

- For U cases, decide whether the exact instruction wording is a maintained contract or replaceable phrasing; evaluate behavior-level alternatives before removal.
- If CI coverage of signed validation and real Trash is required, establish whether the self-hosted runner supplies the opt-in fixture and inspect actual CI run results; neither was available in this read-only audit.
