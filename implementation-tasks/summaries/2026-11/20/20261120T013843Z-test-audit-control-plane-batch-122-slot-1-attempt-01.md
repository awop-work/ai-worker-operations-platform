# test-audit-control-plane-batch-122 実行Summary

- Task: test-audit-control-plane-batch-122
- Worker: slot-1
- Attempt: 14cda3b3-697a-4e32-8f0f-c9cca74e4405
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:38:43.624Z

## 実行結果

Static, read-only audit: 13 test declarations and 13 registered runtime tests: A=11, U=2, B=C=D=E=F=0. Loops are assertions inside tests, not generated test registrations. A identifies contract-critical coverage for which no matching alternative was established; it is not a proof that no alternative exists anywhere. No tests were executed. Execution eligibility and test value are separate dimensions: CI inclusion does not establish a pass or make a test essential. Baseline was supplied as 926772ffe2e8b13644de942190671860012db6c7; no later change was observed in the supplied status, but the current HEAD and working tree were not independently verified.

## 変更Path

- なし

## 検証

- Static inspection only: target files, package.json, CI workflow, compiled-test discovery/filter, tsconfig, requirements, R18 ticket, snapshot implementation and relevant alternative test: 13 declarations / 13 expected registered tests, conditional on successful build and test discovery; no execution performed.

## Findings

- 報告（未検証）: CI eligibility: .github/workflows/ci.yml:18-39 runs npm run check for pull_request and workflow_dispatch; package.json:51-53 builds tests and runs test:run:regular; tsconfig.control-plane-tests.json:69 includes both unit files. scripts/quality/run-compiled-tests.ts:44-60,71-125 discovers compiled .test.js files; scripts/quality/database-gate-test-paths.ts:11-13,126-153 excludes only matching integration paths. Neither file has a test-level skip or environment condition. This is static execution-path evidence, not a CI run result.
- 報告（未検証）: Requirements evidence: requirements/08-maps.md:130-146 requires repository-specific initial analysis, draft preservation and limited editing; implementation-tasks/08-maps/tickets/AWOP-08-04-R18-pr78-runner-evidence-coverage-integrity.md:13-15,38-44,54-60 requires evidence metadata, path and count consistency and preserves permitted editing.
- 報告（未検証）: tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:172 — A — accepts an INITIAL repository-wide ADD-only baseline; checks mode, task identity, scope paths, node identity and operations, and edge ADD. Detects rejection or corruption of the valid incoming baseline contract.
- 報告（未検証）: tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:192 — A — accepts an empty INITIAL repository baseline; verifies empty scope, nodes and edges and zero evidence path/change counts. Important valid empty-repository input, distinct from the non-empty case.
- 報告（未検証）: tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:201 — A — rejects unequal base and target commits while target evidence matches the changed target; detects acceptance of internally consistent evidence for an inconsistent INITIAL commit pair.
- 報告（未検証）: tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:216 — A — rejects CHANGED_PATHS scope, incomplete REPOSITORY path coverage, missing task, empty evidence and unsafe repository identity; five assertions share one registered test. The contract and validation boundary are security and coverage relevant.
- 報告（未検証）: tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:231 — A — rejects each node and edge operation MODIFY, DELETE, RENAME, plus previousPath values undefined, null and src/old-index.ts when the property is present. Nine assertions in one registered test; they detect invalid INITIAL mutation semantics.
- 報告（未検証）: tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:241 — A — rejects eleven independently patched evidence fields: analyzerId=other, analyzerInterfaceVersion=2, analyzerVersion=2.0.0, analysisMode=INCREMENTAL, baseCommitSha=other-base, targetCommitSha=other-target, gitTreeSha=other-tree, analyzedPathCount=1, changeCount=1, unsupportedFormatCount=1, unconfirmedItemCount=1. One test checks required metadata and coverage consistency; failure stops later iterations.
- 報告（未検証）: tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:259 — A — accepts an unreadable path represented by an unconfirmed item outside the persisted node list and verifies one retained node and one unconfirmed item; protects a valid partial-observation user flow rather than merely rejecting inconsistencies.
- 報告（未検証）: tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:291 — A — accepts a legacy draft without codeGraph and one with a graph, checking graph edges stay separate from parent CONTAINS edges and graph is frozen. Compatibility and separation make the combined test valuable; freeze assertion alone is not a reason to classify the entire test as essential.
- 報告（未検証）: tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:298 — A — rejects graph analyzedPaths containing a directory, an edge with a missing target, and an edge owned by an external source. Three invalid graph values are exercised within one registered test; protects incoming graph consistency.
- 報告（未検証）: tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:307 — A — accepts a safe path, rejects a synthetic secret-like graph path, and checks the generic error does not disclose that path; this combines a negative control and a confidentiality boundary.
- 報告（未検証）: tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:330 — A — allows node displayName edit while rejecting an altered codeGraph unresolvedCalls value. requirements/08-maps.md:144 and R18 ticket distinguish editable metadata from protected structure. tests/unit/awop-04-13-initial-impact-baseline.test.ts:69-80 is not a demonstrated duplicate: it changes semantic proposal and node objectId, not the same codeGraph field or positive displayName edit.
- 報告（未検証）: tests/unit/awop-08-04-map-snapshot-guard.test.ts:42 — U — one mocked-transaction test loops over CALLS and IMPORTS self-relations and checks preservation of nullable runner and node displayName fields and relation kind. It exercises readCurrentRepositoryMapSnapshots, not a real Prisma/DB boundary; insufficient evidence to establish unique product-level detection or a matching alternate.
- 報告（未検証）: tests/unit/awop-08-04-map-snapshot-guard.test.ts:53 — U — one mocked-transaction test checks nine mutations: version projectId, mapKind, status, versionNumber; node projectId and mapVersionId; edge projectId, mapVersionId and self-relation CONTAINS. Each must reject with the repository invariant code. src/control-server/persistence/baseline-draft-map-snapshot.ts:141-144,186-188,224-228 has corresponding checks, but normal database queries filter some foreign rows at lines 274-280 and 306-313. The mock bypasses query behavior, and reachability, real-boundary value and an exact alternative remain unestablished; do not infer obsolete or dead solely from the mock.
- 報告（未検証）: There are no data-driven test registrations: all loops occur inside test callbacks, so the parameter lists above are assertion inputs, not additional runtime test names. Assertion loops short-circuit at first failure. D was not assigned: no unmet CI condition or wholly ineffective assertion was established. B/E were not assigned because no alternate matching input boundary, observed outcome and fault was established; F was not assigned because compatibility and reachability were not ruled out.

## Follow-up

- なし
