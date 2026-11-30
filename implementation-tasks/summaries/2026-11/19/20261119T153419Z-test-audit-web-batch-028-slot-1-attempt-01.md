# test-audit-web-batch-028 実行Summary

- Task: test-audit-web-batch-028
- Worker: slot-1
- Attempt: 9c31ff3c-2a58-4667-a479-4a65358b232c
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T15:34:19.294Z

## 実行結果

Static, read-only audit: 18 test declarations register 23 runtime cases, classified A=23, B=0, C=0, D=0, E=0, F=0, U=0. A means the identified distinct contract or user-facing regression is worth retaining; it is not proof that no uninspected test can overlap. No tests were executed. The supplied initial git status reports commit prefix 5583733, consistent with the coordinator baseline; the full current HEAD and working tree were not independently verified.

## 変更Path

- なし

## 検証

- Static inspection only; no commands or tests executed: Reviewed the three test files, CI and TypeScript test entry, selected related tests, implementation, and relevant requirements. Test execution, actual CI outcome, and exact full HEAD were not verified.

## Findings

- 報告（未検証）: Execution and value are separate: package.json:16-17 compiles tests/**/*.ts via tsconfig.test.json:13 and runs top-level dist-test/tests/*.test.js through npm run check; .github/workflows/ci.yml:3-7,59-60 invokes check for pull requests and main pushes. This makes all three files intended CI inputs, conditional on checkout, dependency installation, lint and typecheck succeeding. No actual CI execution or pass is established, and no D classification follows merely from those conditions. The additional nested UI test collection at .github/workflows/ci.yml:62-71 is separate. A valuable test could still fail to execute, and an executed test could still have low value.
- 報告（未検証）: Requirements evidence: spec requirements/03-request-contract.md:82 requires explicit retry of the saved message without appending another; :177-179 requires displaying saved, version-bound impact results without new analysis and distinguishing absent/stale results. Web AGENTS.md and .agents/skills/awop-web-ui/SKILL.md:10-15 require same-origin boundaries, stale-response protection, recovery and keyboard/focus behavior. The tests use mocked APIs/fetch and a React shim; they do not establish server authorization, actual atomicity, real browser focus, or real network guarantees.
- 報告（未検証）: tests/request-impact-analysis-ui.test.ts:49 — A — first confirmation only reads the saved specification and opens its details: checks no pre-click request, loading, contract ID, named impacts, relation labels, paths, reason, limitations, details/summary and no 120-second polling; distinct saved-result presentation and read-only interaction.
- 報告（未検証）: tests/request-impact-analysis-ui.test.ts:65 — A — reopening pending keeps its read and reopening completed revalidates the saved result: pending dialog reopen reuses its request; completed reopen rereads and replaces old result with STALE feedback.
- 報告（未検証）: tests/request-impact-analysis-ui.test.ts:81 — A — saved read shows NOT_SAVED explicitly and retries the same specification: absent-result feedback is not an empty-impact claim; retry retains contract ID.
- 報告（未検証）: tests/request-impact-analysis-ui.test.ts:81 — A — saved read shows STALE explicitly and retries the same specification: stale feedback is not an empty-impact claim; retry retains contract ID. These are separate generated cases from reason=[NOT_SAVED, STALE].
- 報告（未検証）: tests/request-impact-analysis-ui.test.ts:96 — A — saved empty result distinguishes incomplete evidence false: no impacts and no limitations displays the affirmative no-impact result.
- 報告（未検証）: tests/request-impact-analysis-ui.test.ts:96 — A — saved empty result distinguishes incomplete evidence true: no impacts with limitation 'No current map is available' displays inability to identify impacts. Generated from limitations=[[], ['No current map is available']].
- 報告（未検証）: tests/request-impact-analysis-ui.test.ts:105 — A — HTTP timeout releases the modal retry and ignores an old response: 30-second deadline aborts signal, enables same-contract recovery, and a late old unavailable response cannot replace success.
- 報告（未検証）: tests/request-impact-analysis-ui.test.ts:121 — A — network failure keeps recovery as a saved read: one registered test iterates TypeError('network unavailable'), Error('UNAVAILABLE'), Error('INVALID_RESPONSE'); each displays recovery, succeeds on retry and preserves contract ID. These are assertions within one runtime case, not three registrations.
- 報告（未検証）: tests/request-impact-analysis-ui.test.ts:133 — A — access denial displays safe permission feedback without polling: denied response renders permission text and no further read after 120 seconds; this checks UI handling, not authorization enforcement.
- 報告（未検証）: tests/request-impact-analysis-ui.test.ts:143 — A — access denial can be retried and replaced by a successful result: explicit retry after permission feedback replaces it with successful result; recovery differs from the no-polling case.
- 報告（未検証）: tests/request-impact-analysis-ui.test.ts:156 — A — changing request closes old details, aborts reads and ignores a late result: request ID changes while project and contract stay fixed; old modal/result suppressed and signal aborted.
- 報告（未検証）: tests/request-impact-analysis-ui.test.ts:156 — A — changing project closes old details, aborts reads and ignores a late result: project ID changes while request and contract stay fixed; same old-scope checks.
- 報告（未検証）: tests/request-impact-analysis-ui.test.ts:156 — A — changing contract closes old details, aborts reads and ignores a late result: contract ID/scope key changes while request and project stay fixed; same old-scope checks. Generated from scope=[request, project, contract].
- 報告（未検証）: tests/request-impact-analysis-ui.test.ts:172 — A — mismatched saved specification never renders its results: injected API returns another contract ID and UI renders failure rather than that result. tests/request-impact-analysis.test.ts:55 rejects mismatched IDs at the HTTP-client boundary, but does not test this separate UI defense against injected API results; not B.
- 報告（未検証）: tests/request-impact-analysis-ui.test.ts:180 — A — review dialog closes with Escape and keeps Tab focus within the dialog: simulated key handlers verify forward/reverse wrap, Escape close and prevention; mocked focus rather than actual browser keyboard navigation.
- 報告（未検証）: tests/request-impact-analysis-ui.test.ts:204 — A — review dialog lets Tab reach native impact summaries and cycles at the last summary: simulated selector includes summary, normal Tab is not prevented, forward/reverse wraps include summary; complementary to :180, not the same fault.
- 報告（未検証）: tests/request-impact-analysis.test.ts:7 — A — impact projection accepts named results and rejects unexpected fields, unsafe paths and unknown relations: one runtime test checks valid completed/empty and NOT_SAVED/STALE, then rejects malformed statuses, IDs, extra fields, relation, unsafe paths or sensitive text, empty/invalid fields, and oversized lists. Loop values are inputs within the test, not dynamically registered tests.
- 報告（未検証）: tests/request-impact-analysis.test.ts:34 — A — impact client only reads the saved specification through same-origin GET: two calls verify exact project/request/version URL, GET, same-origin credentials, no-store, no body, no CSRF/idempotency headers and forwarded abort signal. Mocked fetch verifies client construction, not server side effects.
- 報告（未検証）: tests/request-impact-analysis.test.ts:55 — A — impact read rejects denied access, failures, invalid status and another specification: internally iterates 401/403/404 without consuming diagnostic body, 500 maps to UNAVAILABLE, and 202 or mismatched contract maps to INVALID_RESPONSE. One registration with multiple HTTP input assertions.
- 報告（未検証）: tests/request-message-retry.test.ts:10 — A — approval preserves send identity after failure and rotates after success: 500 followed by two successes reuses first idempotency key on retry then changes it after success for approval API.
- 報告（未検証）: tests/request-message-retry.test.ts:10 — A — center preserves send identity after failure and rotates after success: identical sequence through center API. Generated from kind=[approval, center]; separate public entry points. tests/request-center/api.test.ts:128-139 covers retained key after a mismatched response, not the same 500 fault and subsequent rotation; not B.
- 報告（未検証）: tests/request-message-retry.test.ts:33 — A — conversation reader preserves reply states and rejects unrelated message identities: accepts a matching UNSENT message ID and rejects unknown status, unrelated ID and missing ID. The three invalid objects are iterations inside one test, not separately registered cases.
- 報告（未検証）: tests/request-message-retry.test.ts:42 — A — saved-message retry sends only its identity and rejects a different returned message: verifies conversation endpoint and retryMessageId-only body, successful same-ID response, then CONTRACT_SCOPE_MISMATCH for another returned ID; tests client-side request/response contract, not server deduplication.
- 報告（未検証）: Declaration/runtime accounting: impact UI 12 declarations / 16 cases; impact client 3 / 3; message retry 3 / 4. Category totals are per runtime case: A 23; B–F and U 0 each. No E judgment is justified because these tests mock the real network/browser boundary. No F judgment is made without evidence of obsolete contracts or unreachable paths, including compatibility and dynamic references. No exact same-boundary alternate was established for a whole case, so no B is assigned. Multi-assertion cases can contain individually overlapping checks even where the case as a whole remains A.

## Follow-up

- なし
