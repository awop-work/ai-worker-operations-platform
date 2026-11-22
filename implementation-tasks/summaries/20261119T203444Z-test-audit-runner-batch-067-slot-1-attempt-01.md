# test-audit-runner-batch-067 実行Summary

- Task: test-audit-runner-batch-067
- Worker: slot-1
- Attempt: 8b1d8f41-9d18-4a5c-a32d-2537d686c209
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T20:34:44.444Z

## 実行結果

Read-only static audit: 17 test declarations register 17 runtime test cases, provisionally A=17, B=0, C=0, D=0, E=0, F=0, U=0. Counts classify whole cases, not each assertion. Execution status and detection value can overlap; CI selection below is not proof of execution or success. No tests were executed. The supplied starting snapshot identifies ceec19c, consistent with the coordinator’s baseline prefix; current HEAD and later workspace changes were not independently verified.

## 変更Path

- なし

## 検証

- Static inspection of four target files, package.json:11-23, .github/workflows/ci.yml:1-18,72-76, selected requirements and neighboring tests: Completed; no test execution or external connection. Baseline current HEAD and worktree were not independently checked.

## Findings

- 報告（未検証）: Basis: spec requirements/08-maps.md:44-80 requires graph facts, imports/calls, unresolved dynamic references, scoped analysis and no local absolute paths. spec requirements/05-local-runner.md:50 prohibits sending local paths; requirements/13-decisions.md:34 requires rejection of pre-restore sessions and results. Classifications are case-level judgments of important detected behavior and distinct fault coverage in inspected evidence, not proof that no alternate exists anywhere in the repository.
- 報告（未検証）: CI: .github/workflows/ci.yml:16-18,72-76 compiles then runs unit tests on a self-hosted macOS ARM64 runner for pull requests and pushes to main. package.json:21-22 includes both tests/unit/*.test.js and tests/unit/*/*.test.js, so all four files are selected if prior steps and compilation succeed. No skip, todo, or conditional registration appears in these files. Actual CI execution and results were not inspected. Selection and A-value are separate dimensions; no D classification is justified merely by unavailable execution evidence.
- 報告（未検証）: tests/unit/initial-analysis/static-code-graph-worker.test.ts:5 — A: actual worker analyzes 12,000 functions and reports 12,000 nodes; both success and malformed-source failure must leave parent timers running and fire one worker exit before promise settlement. Detects event-loop responsiveness and cleanup/settlement on both outcomes, not just parser correctness.
- 報告（未検証）: tests/unit/initial-analysis/static-code-graph-worker.test.ts:41 — A: 50,001 generated function declarations produce CODE_GRAPH_LIMIT_EXCEEDED and one exit before rejection. The unit graph limit test at static-code-graph.test.ts:36 instead exercises 100,001 unresolved calls directly and cannot establish worker failure propagation or exit; it is not a matching B/E substitute. Cost merits measurement, but E is not supported by a matching alternate preserving worker guarantees.
- 報告（未検証）: tests/unit/initial-analysis/static-code-graph.test.ts:6 — A: aliased local call resolves to helper, external and type-only imports produce three import edges including TYPE, dynamic member call stays unresolved and its raw expression is absent. These are distinct graph contract observations in one case.
- 報告（未検証）: tests/unit/initial-analysis/static-code-graph.test.ts:20 — A: missing relative import, dynamic import and shadowing do not invent calls; three unresolved calls are counted, one known call remains, and malformed source returns explicit parse failure. Multiple boundaries share this test.
- 報告（未検証）: tests/unit/initial-analysis/static-code-graph.test.ts:29 — A: optional known-target call is unresolved while normal known call resolves, guarding against false graph edges.
- 報告（未検証）: tests/unit/initial-analysis/static-code-graph.test.ts:36 — A: 100,001 unresolved calls produce graph-limit failure instead of unbounded output. Worker limit test uses a different input limit and worker boundary.
- 報告（未検証）: tests/unit/initial-analysis/static-code-graph.test.ts:42 — A: asset imports resolve only immutable allowed file metadata, excluding missing, escape and .env paths; graph passes protocol parsing, reports correct analyzed paths and edges, no calls/nodes, and one unresolved call. The test supplies metadata only; it does not independently monitor filesystem reads.
- 報告（未検証）: tests/unit/installed-conversation-cli-supervisor.test.ts:14 — A: real file binding/consent store rejects absent binding and consent, stale generation, wrong runner, missing/changed registration, owner and project mismatch; succeeds with consent, switches roots for multiple repositories and after removal, prevents post-stop pending execution, and rejects revoked binding. Adapter-call count, root sequence and workspace existence are also asserted. Alternate tests at tests/unit/runner-conversation-repositories.test.ts:32,65 overlap some project/generation/consent and stop checks but use a stub store and do not cover the entire combined boundary and observations.
- 報告（未検証）: tests/unit/installed-conversation-cli-supervisor.test.ts:105 — A: a scoped owner supervisor with controlled in-flight context rejects overlapping respond and stop resolves pending response as SAFE_STOPPED; checks scoped factory/root and no base-adapter stop. This is a distinct stop-ownership and overlap boundary.
- 報告（未検証）: tests/unit/installed-conversation-cli-supervisor.test.ts:162 — A: inspect rejects each of five registration values before directory preparation: null, different runner, different owner, different server origin, and generation 2. The loop performs five checks inside one registered runtime case, not five generated tests.
- 報告（未検証）: tests/unit/installed-conversation-cli-supervisor.test.ts:188 — A: inspection overlap is rejected and stop during blocked preparation prevents adapter inspection; one base stop is asserted. Distinct inspect lifecycle boundary from respond cancellation.
- 報告（未検証）: tests/unit/local-repository-identity.test.ts:82 — A: tests HTTPS, SSH URL, SCP-like, non-GitHub and already-normalized remote forms, two malformed URL-like fallbacks and percent decoding; rejects nine unsafe remote inputs with sanitized errors. Rejection-loop parameters: absolute local path, file URL, URL with credentials, unsupported SSH user, bad percent escape, invalid UTF-8 escape, encoded traversal, query, fragment. These are nine assertions in one registered case, not generated tests; exact error shape is checked by the shared helper.
- 報告（未検証）: tests/unit/local-repository-identity.test.ts:122 — A: conversion yields relative paths and root '.', rejects paths outside root and non-absolute input, normalizes separators and rejects relative traversal and absolute paths. Uses a temporary directory; assertions concern path confinement, not actual symlink confinement.
- 報告（未検証）: tests/unit/local-repository-identity.test.ts:153 — A: authorized same-project binding plus mocked Git returns expected public identity and no local root; reading local Git identity similarly excludes the root. The Git command runner is mocked, so actual Git behavior is not established.
- 報告（未検証）: tests/unit/local-repository-identity.test.ts:186 — A: mocked Git and binding cases fail closed on non-remote input, changed remote, missing base branch and changed project binding with specific sanitized error classes/messages; four negative checks are one case.
- 報告（未検証）: tests/unit/local-repository-identity.test.ts:246 — A: mocked Git exception containing local root must become the generic Git failure message without disclosing root. This specifically covers error sanitization, distinct from successful output redaction at line 153.
- 報告（未検証）: tests/unit/local-repository-identity.test.ts:276 — A: denied binding combined with invalid repository must return binding-invalid without invoking Git. This tests the authorization-before-external-inspection boundary; line 186 checks a different invalid binding input and does not assert Git was avoided.
- 報告（未検証）: Dynamic registration: none in the four files. Array.from in worker tests generates source text (12,000 and 50,001 functions), not test cases. The 100,001 repeated calls are one graph input. The remote-invalid loop and five inspect mismatches execute inside their single enclosing test cases; their parameters are enumerated above. The authorization test also contains a series of sequential state and session variations, not separate registrations.
- 報告（未検証）: No B or E recommendation is made without an alternate matching input boundary, observed result and fault; no F recommendation is made without a compatibility/dynamic-reference investigation establishing obsolescence. The classification does not imply each assertion must be retained unchanged or that every expensive case is optimal.

## Follow-up

- なし
