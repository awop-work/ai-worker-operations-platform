# test-audit-runner-batch-043 実行Summary

- Task: test-audit-runner-batch-043
- Worker: slot-1
- Attempt: db45f8ea-f2de-4437-85b3-dfade843043b
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-20T06:48:18.035Z

## 実行結果

Static, independent audit of tests/unit/awop-05-11-c2-task-transport.test.ts: 25 test declarations register 54 runtime cases. Primary classifications: A 53, U 1; B/C/D/E/F 0. The counts are registration counts, not evidence that CI actually ran or passed the tests. Execution status and test value are independent and may overlap.

## 変更Path

- なし

## 検証

- Static inspection: target test file, tsconfig.test.json, package.json, .github/workflows/ci.yml, selected requirements: Completed; no tests executed, per task constraint. Runtime and CI outcomes remain unverified.

## Findings

- 報告（未検証）: Scope and evidence: inspected the entire target, CI entry and test compiler configuration; no earlier audit classification was read. Runner AGENTS.md was supplied in project guidance. Relevant requirements include requirements/13-decisions.md:21 and :26 (Artifact sharing and operation-ID retries) and requirements/07-conflict-and-gates.md:323 and :360 (invalidated execution and stale recovery). A means the case exercises an important boundary or flow; uniqueness against every possible external test is not established. No B/E conclusion is made without an exact alternative.
- 報告（未検証）: CI: .github/workflows/ci.yml:72-76 compiles and runs unit tests; package.json:21-22 selects compiled tests/unit/*.test.js, and tsconfig.test.json:4-8 includes the TypeScript target. No skip or conditional registration appears in the target. This establishes the intended CI entry, conditional on checkout, dependency installation, and compilation succeeding, not an observed execution. D and value categories can overlap; no D is established.
- 報告（未検証）: All following locations are in tests/unit/awop-05-11-c2-task-transport.test.ts. :75 configuration validation — U (1): six invalid options throw and an invalid timeout prevents reading the fetch getter; the mixed validation and evaluation-order assertions do not establish whether this whole case is essential contract coverage or low-value implementation-order detail.
- 報告（未検証）:  :94 generated cases, A (2): HTTP 409 → rejected, no invalidation, next heartbeat succeeds; HTTP 503 → unavailable, no invalidation, next heartbeat succeeds. Both check channel-level recovery and error-code boundaries (:93-108).
- 報告（未検証）:  :112 generated cases, A (2): 401/RUNNER_AUTHENTICATION_FAILED and 409/TASK_TRANSPORT_SESSION_STALE each return the appropriate invalidating error and make the next send stale (:111-117).
- 報告（未検証）:  :121 A (1): integrated transport session retains the same identity after a 503 heartbeat and successful retry (:121-128).
- 報告（未検証）:  :141 generated cases, A (8): 401 retire; 403 retire; 409 preserve; 408 preserve; 425 preserve; 429 preserve; 503 preserve; 503 with TASK_TRANSPORT_SESSION_STALE retire. Each checks rejected heartbeat, no private marker in the error, session state, and connected/retired notifications (:131-165).
- 報告（未検証）:  :168 A (1): a thrown channel object retires the session without reading its code getter; protects the exception boundary (:168-184). :187 A (1): authentication failure of a concurrent claim fences an in-flight progress report before network send (:187-220). :223 A (1): 503 claim retries successfully without reconnect/disconnect (:223-236).
- 報告（未検証）:  :249 generated cases, A (8): 401 and 403 → AUTHENTICATION_REQUIRED plus retired; 409 → REJECTED and reusable; 408, 425, 429 and 503 → UNAVAILABLE and reusable; 503 with TASK_TRANSPORT_SESSION_STALE → STALE_SESSION and retired. Exact returned result prevents response-body leakage and a follow-up claim checks the state (:239-271).
- 報告（未検証）:  :275 A (1): invalid JSON returns INVALID_RESPONSE but keeps the channel; credential failure returns CREDENTIAL_UNAVAILABLE then stale (:275-297). :300 A (1): caller cancellation reaches fetch, maps to unavailable and leaves claim reusable (:300-330). :333 A (1): timeout aborts the request, maps to unavailable and permits retry (:333-356).
- 報告（未検証）:  :360 generated cases, A (4): authentication, stale-response, stale-command, and closed-channel each disconnect and reconnect before the next claim; the first three have an initial claim while closed-channel does not (:359-412). Event ordering here detects the recovery sequence rather than only mock order.
- 報告（未検証）:  :416 A (1): connect/claim/result endpoints, bearer header, absence of credential and local path in bodies, and result wire fields (:416-503). :506 A (1): authorized repository identity and lease heartbeat wire identity versus idle heartbeat (:506-624). :628 A (1): forbidden payload is not sent and a stale claimed session is rejected (:628-691). :694 A (1): three inner iterations alter session ID, runner ID, or restore generation; all return stale twice and perform only one claim fetch (:694-718). These three iterations are not separate registered tests.
- 報告（未検証）:  :721 A (1): a timed-out result send returns unavailable without channel invalidation, followed by successful retry (:721-768).
- 報告（未検証）:  :772 generated cases, A (10): timeout, throw, http-error, auth, pre-send, auto-retry, sticky, switch-scanner, scope-identity, taskless. All check send failure and expected session/delivery state; timeout/throw/http-error/auto-retry/sticky also check no second write for changed or repeated artifact and after reconnect; switch-scanner additionally changes scanner; scope-identity changes scope; auth checks retirement and no replay after reconnect; pre-send verifies zero initial writes and permits one after reconnect; taskless checks the initial-analysis endpoint and rejects repeat. Evidence :771-905. These tests use a simulated receiver explicitly without idempotency (:793-794), not a real network/storage boundary.
- 報告（未検証）:  :909 A (1): closing an in-flight artifact request produces unavailable with delivery unknown (:909-941). :944 A (1): one registered case internally exercises four command payloads: empty extra, integration-confirmation with snapshot, git with snapshot, integration-confirmation with null snapshot. It accepts and normalizes the first two and rejects the last two; accepted cases check command and result identity/status (:944-1033). Despite the name, the assertions do not demonstrate an actual Result resend; do not count that behavior as verified.
- 報告（未検証）:  :1036 A (1): session plus HTTP connector dispatch a claimed command and send the result to the messages endpoint (:1036-1150). :1154 generated cases, A (2): result HTTP 401 retires, disconnects and reconnects; 503 preserves the session with no reconnect (:1153-1197).
- 報告（未検証）:  :1201 A (1): a different client cannot bind a session it did not establish; the same case also checks binding integrity, handler validation and handler getter read order (:1201-1296). :1300 A (1): five internal payload iterations cover action=CANCEL and operation=cancel accepted and normalized; action+operation, action+extra and operation+extra rejected with no dispatch/result (:1300-1341). These are five iterations of one registered case, not five node:test cases.
- 報告（未検証）: Registration arithmetic: 18 standalone declarations + 7 loop declarations expanded to 2+2+8+8+4+10+2 = 36 cases = 54 total. Inner loops at :75, :694, :944, :1201 and :1300 do not register new tests. The context reports baseline ceec19caf5a86c11c8bd5c9709473338aa5586ae; no later change was evidenced in inspected files, but current HEAD and worktree equality were not independently verified because no shell/git inspection tool was available.

## Follow-up

- なし
