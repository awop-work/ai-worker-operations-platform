# test-audit-runner-batch-043 実行Summary

- Task: test-audit-runner-batch-043
- Worker: slot-1
- Attempt: 312fd79e-426d-41c7-881d-5d83305042e0
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-19T19:38:56.643Z

## 実行結果

Read-only static audit: 25 test declarations register 54 runtime cases; 50 provisionally classified A and 4 U. Complete uniqueness across the repository and the actual checked-out commit were not independently verified, so the audit is partial. No tests were executed and no files changed.

## 変更Path

- なし

## 検証

- Static inspection only: target test, package.json, tsconfig.test.json, .github/workflows/ci.yml, relevant requirements: Completed; no tests or implementation commands executed. CI execution and repository-wide uniqueness remain unverified.

## Findings

- 報告（未検証）: Basis: requirements/05-local-runner.md:48-50,121,143 requires credential/session safety, path confidentiality, fresh sessions, stale-update rejection and no duplicated processing; requirements/09-interface-and-artifacts.md:113,119,222-224 covers Runner communication, operation identity and pre-send secret scanning. These are spec-repository paths; all test paths below are runner-repository paths. A means the inspected case exercises an important contract or safety/recovery flow, but uniqueness is provisional pending a comprehensive alternate-test comparison.
- 報告（未検証）: CI: tsconfig.test.json:7 includes tests/**/*.ts; package.json:21-22 compiles and selects the target via the unit glob; .github/workflows/ci.yml:72-76 invokes both steps on pull requests and pushes to main, provided prerequisite checkout/dependency steps succeed. No skip/only or CI condition was observed in the target. This is static eligibility, not proof of a completed CI run. Execution status and value are independent and can overlap; no D classification follows merely from CI prerequisites.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:75 — U, one case: six invalid settings throw; additionally an invalid timeout prevents reading a later fetch getter. Configuration validation and ordering are mixed, and importance/duplication of the private getter-order check is unresolved.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:94 — U ×2, status=409 and status=503: explicit distinct error code, non-invalidation, then successful heartbeat retry. :141 covers session-level notification for these statuses, but does not assert the same code and successful second send; exact redundancy is unproven.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:112 — A ×2: 401/RUNNER_AUTHENTICATION_FAILED and 409/TASK_TRANSPORT_SESSION_STALE each yield the expected invalidating error followed by stale-session rejection on reuse.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:121 — A: transient 503 causes heartbeat rejection while session identity survives and a subsequent heartbeat succeeds; exercises session-level recovery.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:141 — A ×8: status/retire parameters 401/true, 403/true, 409/false, 408/false, 425/false, 429/false, 503/false, 503 with TASK_TRANSPORT_SESSION_STALE/true. Each checks rejected heartbeat, sanitized error, current-session state and connection/retirement notifications. These are separate registered cases, not just assertion-loop iterations.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:168 — U: thrown channel object retires the session and its code getter is never read. Fail-closed behavior is meaningful, but whether avoiding that specific getter is a required trust boundary or a low-value implementation detail is unresolved.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:187 — A: a delayed credential lookup for progress reporting races a 401 claim; the pending report rejects stale and zero progress requests are sent, testing cross-operation session fencing.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:223 — A: first claim 503 then EMPTY produces two attempts without reconnect or disconnect, exercising temporary-failure recovery in the claim loop.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:249 — A ×8: status/code/retire = 401/AUTHENTICATION_REQUIRED/true, 403/AUTHENTICATION_REQUIRED/true, 409/REJECTED/false, 408/UNAVAILABLE/false, 425/UNAVAILABLE/false, 429/UNAVAILABLE/false, 503/UNAVAILABLE/false, and 503 with TASK_TRANSPORT_SESSION_STALE/STALE_SESSION/true. Codes have the RUNNER_TASK_HTTP_ prefix. Each checks sanitized classified result and next claim's stale or EMPTY outcome.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:275 — A: malformed claim JSON returns INVALID_RESPONSE and permits later claim; subsequent credential-read failure returns CREDENTIAL_UNAVAILABLE then fences the channel as stale.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:300 — A: caller cancellation reaches the in-flight fetch, returns UNAVAILABLE, and permits a subsequent claim. :333 differs in cancellation source.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:333 — A: timeout aborts the pending claim request, returns UNAVAILABLE, and permits a subsequent claim.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:360 — A ×4: authentication, stale-response, stale-command and closed-channel parameters each assert disconnect/reconnect followed by a later claim; event order differs for the already-closed channel. Exact event ordering is included alongside the recovery behavior.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:416 — A: mocked HTTPS transport connects, claims and sends a result through the expected endpoints, places authentication in the header rather than body, excludes local root from request bodies, and checks result wire fields.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:506 — A: authorized repository ID survives in lease heartbeat wire data; idle heartbeat omits task/project identity and lease envelope contains the intended identity and payload.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:628 — A: forbidden result payload is rejected before any message request, then a stale-session claimed command is rejected. :694 also covers stale session but this case uniquely combines pre-send forbidden-data protection with that check in the inspected evidence.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:694 — A: one registered case iterates mismatched session ID, runner ID and restore generation; each claim is rejected stale, subsequent reuse remains stale, and only one fetch occurs. These three are internal iterations, not three registered cases.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:721 — A: timed-out result send reports unavailable without session invalidation and a subsequent send succeeds; its message-send boundary differs from claim timeout at :333.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:772 — A ×10: timeout, throw, http-error, auth, pre-send, auto-retry, sticky, switch-scanner, scope-identity and taskless. Each checks the first send outcome and received count; pre-send recovers after reconnect, auth retires, taskless checks initial-analysis endpoint and refuses repeat; other paths reject repeated/changed operations or payloads, preserve one write across reconnect, with additional scanner-switch or scope-identity checks where selected. The mock receiver explicitly does not deduplicate, making the no-second-write assertion material. These are mocked fetch tests, not real-network E candidates.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:909 — A: closing a channel during an in-flight artifact request reports unavailable with delivery=unknown rather than asserting known non-delivery.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:944 — A: one registered test iterates four command payloads: {}, INTEGRATION_CONFIRMATION with snapshot ID, git with snapshot ID, and INTEGRATION_CONFIRMATION with null snapshot. The first two reach ingress and produce a result with matching operation ID; the latter two are rejected before ingress/result. Despite the title, the test does not perform or prove a resend.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:1036 — A: injected HTTP connector, real RunnerTransportSession and claim loop dispatch a command and send a result through connect/claim/messages endpoints; the transport is mocked, not a real server.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:1154 — A ×2: result-send HTTP 401 retires/disconnects/reconnects, whereas 503 leaves the session intact without reconnect. Both check event sequence and resulting session state.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:1201 — A: another client cannot bind an established session; genuine binding is accepted, copied binding is rejected before reading handlers, invalid handler variants throw, and valid handlers produce a runnable loop. Security-relevant ownership and private ordering assertions coexist.
- 報告（未検証）: tests/unit/awop-05-11-c2-task-transport.test.ts:1300 — A: one registered case internally iterates action=CANCEL and operation=cancel (accepted and normalized), both fields together, action plus extra, and operation plus extra (all rejected); checks ingress and result dispatch in each branch.
- 報告（未検証）: Counts by runtime registration: A=50, B=0, C=0, D=0, E=0, F=0, U=4; total 54. Seven looped declaration sites produce 36 cases, and 18 other sites produce one each. Internal loops at :75, :694, :944, :1201 and :1300 do not register extra tests. No B/E conclusion is made without a confirmed matching alternative; no F conclusion is made without compatibility/dynamic-reference evidence.
- 報告（未検証）: Baseline: supplied starting status names ceec19c, consistent with the coordinator's ceec19caf5a86c11c8bd5c9709473338aa5586ae, but no current Git HEAD or working-tree comparison was available through the supplied read-only tools; no later-change evidence was observed. No existing audit classifications were consulted.

## Follow-up

- For final A-versus-U decisions, compare candidate alternate tests across the authorized Runner scope for the same input, observed result and fault; verify current HEAD and diff against ceec19caf5a86c11c8bd5c9709473338aa5586ae using an authorized read-only Git facility.
