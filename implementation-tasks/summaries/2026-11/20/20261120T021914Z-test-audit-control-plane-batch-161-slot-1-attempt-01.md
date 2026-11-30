# test-audit-control-plane-batch-161 実行Summary

- Task: test-audit-control-plane-batch-161
- Worker: slot-1
- Attempt: 26c23384-906a-4a28-83db-ae06ebcddb4f
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:19:14.769Z

## 実行結果

Static, read-only audit: 15 test declarations register 15 top-level runtime tests: A=13, U=2, B=C=D=E=F=0. Loops inside test callbacks are multiple assertions within one registered test, not generated test registrations. A denotes an essential contract or security boundary for which no equivalent alternate was established in the inspected evidence; it is not proof that the entire repository has no duplicate. Execution status and test value are separate dimensions and may overlap. No tests were executed. The provided baseline is 926772ffe2e8b13644de942190671860012db6c7; the actual current HEAD was not independently verified.

## 変更Path

- なし

## 検証

- Static inspection only: target test files, package.json, tsconfig.control-plane-tests.json, CI workflow, compiled-test discovery and gate filtering, relevant requirements and a related CLI test: Completed without test execution or external connections. CI inclusion inferred from source; current HEAD and actual CI runs were not verified.

## Findings

- 報告（未検証）: Execution: .github/workflows/ci.yml:3-5,18-39 runs npm run check for PR and manual dispatch; package.json:51-53 compiles tests and runs test:run:regular. tsconfig.control-plane-tests.json:67-70 includes all three awop-*.test.ts files. scripts/quality/run-compiled-tests.ts:44-54,71-85,98-125 discovers compiled .test.js files; scripts/quality/database-gate-test-paths.ts:11-13,126-153 restricts gate exclusions to integration paths, not these unit files. The declarations have no skip or environment guard. This establishes intended CI entry, not observed CI execution or passing status.
- 報告（未検証）: Relevant requirements: spec requirements/09-interface-and-artifacts.md:35,113,136 require CLI conversation, shared request flows and server authorization; requirements/10-deployment-and-quality.md:124 requires rejection of different restore generations. These support the security and user-flow assessments but do not by themselves prove test uniqueness.
- 報告（未検証）: tests/unit/awop-runner-bearer-route-outcomes.test.ts:99 — U: 'bearer routes preserve rejection, success, precedence and downstream error mapping'. Internal loop covers connect, remote-cancel claim, results, and confirmation; for each it checks missing/Basic authorization 401, valid bearer success (200/200/204/204), thrown Error and fake auth-code object as route-specific 503, unavailable dependency preceding missing auth, and malformed JSON 503. Public response checks have value, but uniqueness across all route tests was not established; no removal recommendation.
- 報告（未検証）: tests/unit/awop-runner-bearer-route-outcomes.test.ts:127 — A: 'session and credential routes map explicit authentication rejection to 401'. For connect and credentials, null authentication produces 401 and the expected public authentication error.
- 報告（未検証）: tests/unit/awop-runner-bearer-route-outcomes.test.ts:138 — A: 'remote cancel routes reject null before transport'. For claim, results, and confirmation, null authentication returns 401 and the aggregate downstream call count does not increase; protects authorization before mutation.
- 報告（未検証）: tests/unit/awop-runner-bearer-route-outcomes.test.ts:151 — A: 'remote cancel routes preserve stale, invalid and unavailable responses'. Checks result stale 409, repository invalid input 503 with taskId detail, fake stale-coded object sanitized to 503, confirmation INVALID 400, undefined outcome and thrown failure sanitized to 503. It tests HTTP error classification, not actual database stale rejection.
- 報告（未検証）: tests/unit/awop-runner-bearer-route-outcomes.test.ts:195 — A: 'credentials accepts missing authorization and rejects malformed before reading replacement'. Checks absent auth success and forwarded input, malformed Basic 401 before replacement-header access, valid bearer plus replacement forwarding, and failure/dependency unavailability 503. The header-access check is an internal ordering assertion bundled with public credential handling.
- 報告（未検証）: tests/unit/awop-runner-bearer-route-outcomes.test.ts:222 — A: 'conversation delivery preserves validation precedence and response classification'. Five bodies cover empty, bad session plus generation, negative generation plus invalid result, invalid result, and empty text; assert respective 400/503 responses, no auth or delivery for malformed cases, missing bearer 401, valid acceptance, and operation conflict 409. Malformed JSON is also 503. This is route-layer behavior with mocks, not persistence or idempotency proof.
- 報告（未検証）: tests/unit/awop-runner-bearer-route-outcomes.test.ts:260 — A: 'conversation claim maps invalid input and stale Session outcomes'. Invalid version returns 400 and mocked stale-session outcome returns 409 with error code; validates public route mapping, not underlying session invalidation.
- 報告（未検証）: tests/unit/awop-runner-cli-chat.test.ts:49 — A: 'CUI intake maps ordinary messages and answers with their existing question ID to AWOP’s normal message writer'. Checks sent receipt and mapping of ordinary message to QUESTION, answer to ANSWER with original question ID, requester identity and CLI entry point; important user flow.
- 報告（未検証）: tests/unit/awop-runner-cli-chat.test.ts:57 — A: 'foreign owner, stale session, another project and revoked binding cannot mutate or read chat'. Exercises changed owner, session, runner, restore generation and command project, followed by revoked binding for send/read; checks stale errors and no writes, with one pending read before revocation.
- 報告（未検証）: tests/unit/awop-runner-cli-chat.test.ts:72 — A: 'send and read reject each stale Runner binding before side effects'. Nine target overrides: projectId, requesterUserId, runnerId, runnerOwnerUserId, projectBindingProjectId, projectBindingRunnerId, projectBindingStatus=REVOKED, currentSessionId, currentRestoreGeneration. Both send/read reject with no writes or result reads; ALLOWED binding succeeds. tests/unit/cli-chat-intake.test.ts:126-149 exercises similar overrides for context/history, not the same send/read result boundary, so is not a proven B alternative.
- 報告（未検証）: tests/unit/awop-runner-cli-chat.test.ts:95 — A: 'result reads reject mismatched stored command identities before reading a result'. Ten stored-record parameters: null, false, 0, empty string, different runnerId, sessionId, restoreGeneration, command requestId, actor userId, or WEB entryPoint. Each gets stale and no result read; a valid record gives PENDING and exactly one result read.
- 報告（未検証）: tests/unit/awop-runner-cli-chat.test.ts:117 — A: 'send and result HTTP routes preserve success and stale-session responses'. Through the route and mocked dependencies, checks SENT receipt, PENDING query, stale-session 409, invalid body 400 even without bearer, and exactly one write. This route mapping is a different boundary from direct cli.send/read tests.
- 報告（未検証）: tests/unit/awop-session-activity-route.test.ts:25 — A: 'explicit activity renews the browser cookie with the server idle deadline'. Checks material forwarded to operation, 204, no-store, Expires matching server idle deadline, HttpOnly, SameSite=Lax and Secure cookie attributes.
- 報告（未検証）: tests/unit/awop-session-activity-route.test.ts:37 — A: 'missing CSRF, foreign origins and missing sessions cannot extend a session'. Missing CSRF token and foreign origin each yield 403 and no cookie; missing session cookie yields 401, and operation is never called across the three cases.
- 報告（未検証）: tests/unit/awop-session-activity-route.test.ts:48 — U: 'expired, revoked or generation-invalid sessions are not revived; failures do not issue a cookie'. Loop parameters are operation returning null and operation throwing a store error; both assert no Set-Cookie and either 401 or 503. This does not instantiate expired, revoked or generation-invalid sessions, and accepts swapped 401/503 outcomes. The no-cookie assertion still detects a meaningful security regression; uncertainty is about claimed state coverage and uniqueness, not automatic D.
- 報告（未検証）: There are no loop-generated test registrations in the three target files. All listed loop parameters execute within their enclosing single top-level test. No B or E was assigned without an alternate covering the same input boundary, result and fault; no D was inferred merely from static analysis or a weak assertion; no F was assigned without obsolete-contract and dynamic-reference evidence.

## Follow-up

- なし
