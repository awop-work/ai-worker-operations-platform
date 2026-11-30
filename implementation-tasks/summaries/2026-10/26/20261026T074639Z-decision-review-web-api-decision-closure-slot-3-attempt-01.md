# decision-review-web-api-decision-closure 実行Summary

- Task: decision-review-web-api-decision-closure
- Worker: slot-3
- Attempt: d977ecfc-f646-47db-a063-5240c230fcd1
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-10-26T07:46:39.960Z

## 実行結果

Read all three current API owners and relevant helpers, consumers, tests, requirements and installed Protocol. Identified two Human Gate correctness gaps and one small Map normalization cleanup. KEEP Settings permission/resource invariants: typed parsing distinguishes malformed data, scope mismatch, operation-specific REQUEST_FAILED/403 denial and outages; existing assertions protect that ordering. Descriptor reads avoid invoking ordinary field getters. Current component generation guards remain separate from response validation. Static review only; no execution or overall Web acceptance claim.

## 変更Path

- なし

## 検証

- shasum -a 256 src/app/{human-gates/human-gates-api,project-maps/project-maps-api,project-settings/project-settings-api}.ts: All three hashes match the task contract.
- Read-only source, reference, caller and test inspection using rg/sed: Completed within the declared repositories. No writes, executable imports, tests, builds, browser sessions or external connections.

## Findings

- 報告（未検証）: [P2] Bind the returned Gate to the requested operation subject. Location: src/app/human-gates/human-gates-api.ts:485–487 @ sha256:bca9d2578551b4f042971872257ca85ae6dd0259c8885171720084cddfebd7bf.
  Observed: parseOperationResult checks the requested project and humanGateId, but parseGate receives only projectId. A well-formed gate-2 from the same project therefore passes alongside a result correctly identifying requested gate-1. HumanGates.tsx:629–647 then replaces whichever inbox entry matches result.gate.humanGateId, selects that Gate and announces success. Its operation-token/generation checks establish that the request is current; they cannot detect the wrong response subject.
  Proposal: make operation-response normalization own this subject invariant and return the existing typed HumanGateOperationResponse only after checking the parsed Gate against the requested humanGateId. Keep list parsing unchanged and preserve Gate-before-result parsing/error order.
  Smallest complete scope: human-gates-api.ts plus tests/human-gates/api.test.ts; HumanGates.tsx is the affected consumer, requiring no new validation layer.
  Existing public assertions: api.test.ts:74 checks the successful endpoint/body and choice projection; :112 rejects another project; :123 rejects missing actor context. Missing regression: operate receives a valid same-project gate-2 with an otherwise valid gate-1 result and rejects INVALID_RESPONSE. Do not assume an exact version increment or enforce Gate/result snapshot-version equality without the canonical C4 concurrency guarantee.
- 報告（未検証）: [P2] Preserve transport INVALID_RESPONSE before the Human Gate status mapping. Location: src/app/human-gates/human-gates-api.ts:367–375 @ sha256:bca9d2578551b4f042971872257ca85ae6dd0259c8885171720084cddfebd7bf.
  Observed: src/browser/api-client.ts rejects malformed successful JSON and non-record payloads with BrowserApiClientError.code=INVALID_RESPONSE. mapClientError ignores that code and falls through to UNAVAILABLE. Consequently malformed HTTP response bodies receive a different public classification from malformed Gate DTOs, which retain HumanGatesError(INVALID_RESPONSE). HumanGates.tsx:83 distinguishes these outcomes in user-visible error text. Project Maps already preserves this transport code explicitly.
  Proposal: retain existing domain errors first, then map branded BrowserApiClientError(INVALID_RESPONSE) to HumanGatesError(INVALID_RESPONSE), before applying the existing HTTP-status rules. This is a local error-normalization correction; no shared error framework is needed.
  Smallest complete scope: human-gates-api.ts and tests/human-gates/api.test.ts; api-client.ts and HumanGates.tsx are evidence/consumers only.
  Existing public assertions: Human Gate API tests reject malformed project/actor DTOs as INVALID_RESPONSE, but contain no assertion for malformed JSON through the real Browser API client. Missing regression: exercise a successful HTTP response whose JSON parsing fails through createBrowserApiClient and assert INVALID_RESPONSE; preserve 403→ACCESS_DENIED and 409→CONFLICT when adding the error-mapping coverage.
- 報告（未検証）: [P3] Remove the unreachable private alias layer instead of retaining two initial-analysis schemas. Location: src/app/project-maps/project-maps-logic.ts:704–719 and :745–758 @ sha256:d48c2c934c2111c464b4827b543e5c4cf5fc4835136e536b6d58174d17ad5838. API entry: project-maps-api.ts:357 @ sha256:99f9cc3fdd1c7d02c34708a0d3a46d19df9066334806791408d24c8181184c84.
  Observed: private parseInitialAnalysis has exactly one caller. That caller requires every canonical field and copies only canonical names into canonicalAnalysis. The helper's repository/branch/runner aliases therefore never receive source aliases. Required-field and safe-text knowledge is nevertheless split between the copying loop and the helper, while the intermediate remains Record<string, unknown>. This is confirmed internal duplication, not evidence that server compatibility is unused.
  Proposal: use one strict initial-analysis parser returning InitialAnalysisView|null, owning required canonical fields, explicit null handling and text validation. Remove the private unreachable aliases and intermediate schema-copy layer. Preserve descriptor-based reads, current required-field/read order, optional progress behavior and the selection-identity checks. Keep raw-versus-payload envelope handling unchanged.
  Smallest complete scope: project-maps-logic.ts; reuse tests/project-maps/logic.test.ts and api.test.ts. No component changes or new module/class are needed.
  Existing public assertions: logic.test.ts:246–269 already covers explicit null, missing fields, alias substitution rejection and mismatched selections; api.test.ts:362–379 protects the exact D0 fixture and nested Runner identity. No additional test is needed merely to delete dead aliases. If consolidating the parser, the meaningful uncovered boundary is an accessor-backed required canonical field: reject INVALID_RESPONSE without invoking its getter.

## Follow-up

- なし
