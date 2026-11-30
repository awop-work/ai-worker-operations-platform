# test-audit-web-batch-003 実行Summary

- Task: test-audit-web-batch-003
- Worker: slot-3
- Attempt: bfe2120f-0bbb-4c92-a0b8-616ef6e6ae55
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T14:34:38.759Z

## 実行結果

Static, independent audit: 21 test declaration sites register 27 runtime tests: A=25, C=2, B=D=E=F=U=0. The 20 ordinary declarations each register one test; one loop declaration registers seven. Internal assertion loops are not separate tests. Categories describe primary value; execution status is separate and can overlap. No tests were executed. The supplied starting git status names commit 5583733, consistent with the coordinator's baseline 5583733c9cd364f7ea29028c2b09e6de6e3f7992; full HEAD and subsequent changes were not independently verified.

## 変更Path

- なし

## 検証

- Static inspection only: target test, package.json, tsconfig.test.json, tsconfig.test-render.json, CI workflow, related tests and relevant requirements: Completed; no test execution or external connection. CI inclusion is conditional on earlier steps succeeding.

## Findings

- 報告（未検証）: Execution: package.json:16-17 compiles tests/**/*.ts (tsconfig.test.json:13) and runs only top-level dist-test/tests/*.test.js. The target is nested and is instead collected by find dist-test/tests -mindepth 2 and run in .github/workflows/ci.yml:59-71, provided earlier check, compilation and setup succeed. The render tsconfig includes TSX only, but the preceding npm run check compiles this TS file. Static configuration is not evidence of an actual successful CI run; none of these tests is D merely because npm test alone omits them.
- 報告（未検証）: tests/current-user/api.test.ts:17 — A: registration removal through default client; encoded ID, DELETE, same-origin credentials, CSRF and successful 204 at the combined adapter/transport boundary. tests/api-client.test.ts:46 tests DELETE transport alone, not ID encoding and current-user adapter composition.
- 報告（未検証）: tests/current-user/api.test.ts:38 — A: one registered test, five internal inputs: HTTP 401→AUTHENTICATION_REQUIRED, 403→CSRF_REJECTED, 404→NOT_FOUND, 503→UNAVAILABLE, thrown error→UNAVAILABLE; checks sanitized failure objects.
- 報告（未検証）: tests/current-user/api.test.ts:55 — A: invalid CSRF blocks transport and yields CSRF_TOKEN_MISSING; missing delete transport yields UNAVAILABLE rather than success.
- 報告（未検証）: tests/current-user/api.test.ts:69 — A: parses required userId/displayName and discards extra email from DTO.
- 報告（未検証）: tests/current-user/api.test.ts:80 — A: one test loops over seven malformed DTOs: empty object; empty userId; NUL in userId; missing userId with empty, blank, NUL-containing or numeric displayName. The latter four do not independently establish display-name validation when a valid userId is present; the title overstates what those inputs isolate.
- 報告（未検証）: tests/current-user/api.test.ts:94 — A: /api/auth/me success DTO, 401 UNAUTHENTICATED, 403 ACCESS_DENIED and 503 UNAVAILABLE; mocked browser client, not a server authorization test.
- 報告（未検証）: tests/current-user/api.test.ts:130 — A: thrown lookalike authentication error, throwing DTO getter and throwing result getter all become UNAVAILABLE rather than spurious login/authentication outcomes.
- 報告（未検証）: tests/current-user/api.test.ts:148 — A: error-detail helper accepts structured failure and rejects Error lookalikes and throwing status accessor; assertion targets safe interpretation rather than transport.
- 報告（未検証）: tests/current-user/api.test.ts:156 — A: owner-scoped project runner projection and endpoint; rejects mismatched project and an ownerUserId-bearing projection. Runner-settings parser test at tests/runner-settings/logic.test.ts:177 is related but does not demonstrate the identical API boundary and full set of outcomes.
- 報告（未検証）: tests/current-user/api.test.ts:248 — C: one test loops through REQUEST_FAILED 401→ACCESS_DENIED, 403→ACCESS_DENIED, 503→UNAVAILABLE, INVALID_RESPONSE 401→INVALID_RESPONSE, INVALID_PATH 403→UNAVAILABLE, and separately thrown error→UNAVAILABLE. Its exact getter access sequence is private implementation detail; it also has valuable outcome assertions, so C does not imply safe deletion without preserving mappings. Execution and value can overlap.
- 報告（未検証）: tests/current-user/api.test.ts:275 — A: logout forwards CSRF, succeeds, rejects missing token and normalizes a throwing logout accessor to LOGOUT_FAILED. Mocked transport does not establish server CSRF enforcement.
- 報告（未検証）: tests/current-user/api.test.ts:303 — A: pairing sends empty body and CSRF to pairing endpoint, accepts a valid receipt and rejects invalid response with insecure URL/noncanonical timestamp; combined invalid input does not isolate which field causes rejection. Pairing is an important flow (requirements/05-local-runner.md:40-44).
- 報告（未検証）: tests/current-user/api.test.ts:341 — A: one test loops HTTP 401→AUTHENTICATION_REQUIRED, 403→CSRF_REJECTED, 503→UNAVAILABLE, then checks missing CSRF. The mocked failure objects contain no sensitive payload, so the title's non-leak claim is narrower than it suggests.
- 報告（未検証）: tests/current-user/api.test.ts:360 — C: one test loops (remove, REQUEST_FAILED,404→NOT_FOUND), (remove, INVALID_RESPONSE,400→UNAVAILABLE), (pair, REQUEST_FAILED,400→INVALID_REQUEST), (pair, REQUEST_FAILED,503→UNAVAILABLE), (pair, INVALID_RESPONSE,400→INVALID_RESPONSE). Exact code/status getter ordering is implementation detail, but the same test also verifies meaningful mappings; preserve those not otherwise covered before removing it.
- 報告（未検証）: tests/current-user/api.test.ts:390 — A: one test, 36 internal combinations from intent={UNCONFIGURED,ENABLED,MANUALLY_PAUSED} × status={AVAILABLE,PAUSED,OFFLINE} × reason={READY,SETUP_REQUIRED,MANUAL_PAUSE,NOT_READY}. Accepts UNCONFIGURED:{PAUSED,OFFLINE}:SETUP_REQUIRED; MANUALLY_PAUSED:{PAUSED,OFFLINE}:MANUAL_PAUSE; ENABLED:AVAILABLE:READY; ENABLED:{PAUSED,OFFLINE}:NOT_READY. Rejects other 29; accepted values also checked frozen. This tests receipt consistency, not actual state transition authorization.
- 報告（未検証）: tests/current-user/api.test.ts:412 — A: one test, 12 internal combinations status={AVAILABLE,PAUSED,OFFLINE} × reconnecting={false,true} × reconnectStatus={null,RECONNECT_REQUIRED}. Accepts AVAILABLE:false:null, PAUSED:false:null, OFFLINE:true:RECONNECT_REQUIRED; rejects other nine and checks accepted projection/frozen item.
- 報告（未検証）: tests/current-user/api.test.ts:435 — A: adapter GET and POST preserve encoded owner runner path, RESUME action, expectedVersion and CSRF and return receipt. tests/current-user/api.test.ts:485 exercises actual transport for PAUSE rather than identical RESUME/result behavior, so not classified B.
- 報告（未検証）: tests/current-user/api.test.ts:450 — A: one test with nine invalid receipt inputs: mismatched runner ID; version -1, 1.5, MAX_SAFE_INTEGER+1; inconsistent READY, UNCONFIGURED, AVAILABLE; unknown REVOKED status; extra credential. Several combinations overlap the matrix at :390, but ID, version, unknown status and secret field are additional boundaries.
- 報告（未検証）: tests/current-user/api.test.ts:463 — A: seven generated runtime tests, each checks both GET and POST normalization: HTTP 401→AUTHENTICATION_REQUIRED; 403→ACCESS_DENIED; 404→NOT_FOUND; 410→NOT_FOUND; 409→CONFLICT; 422→INVALID_REQUEST; 500→UNAVAILABLE. Each name is 'availability maps HTTP <status> without raw errors'. No raw body is supplied, so these assert normalized output rather than actual handling of a sensitive payload.
- 報告（未検証）: tests/current-user/api.test.ts:473 — A: invalid token and negative expectedVersion each prevent POST; distinguishes CSRF_TOKEN_MISSING and INVALID_REQUEST. It does not prove server-side stale-version rejection.
- 報告（未検証）: tests/current-user/api.test.ts:485 — A: composed availability adapter and real BrowserApiClient with injected fetch checks GET/POST path, same-origin credentials, no-store, CSRF and POST JSON body. This is not a real network/server boundary; generic transport test tests/api-client.test.ts:109 lacks the composed availability adapter boundary.

## Follow-up

- なし
