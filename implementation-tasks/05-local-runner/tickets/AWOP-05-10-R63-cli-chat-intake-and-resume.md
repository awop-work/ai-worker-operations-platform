# AWOP-05-10-R63: CLI chat intake and resume server boundary

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：e8dc2e2fd70670c87aa56df35f0c45c33550ba85
- 優先度：P1
- 見積もり：3人日
- 対応要件：requirements/03-request-contract.md §6.1、§6.5、requirements/05-local-runner.md §8
- 依存：AWOP-05-10-R54-AUTH（DONE）、AWOP-05-10-R55-CHAT（DONE）

## 目的

Support the user-approved terminal flow: `awop-runner chat --project-id <project>` begins a new Request conversation; adding `--request-id <request>` resumes that Request. The existing Request/Task Contract approval/planning rules remain authoritative: Task creation happens after requester approval, not immediately on starting chat. This server Ticket supplies the authenticated, idempotent intake/resume/context/approval boundary for the Runner client Ticket R64. No `task create` alias is needed.

## Write Scope

- `src/control-server/runner-transport/request-cli-conversation.ts`
- `src/control-server/persistence/task-contract-approval/store.ts`
- `src/app/api/runner/v1/conversation/start/route.ts`
- `src/app/api/runner/v1/conversation/context/route.ts`
- `src/app/api/runner/v1/conversation/approval/route.ts`
- `src/app/api/runner/v1/conversation/send/route.ts`
- `src/app/api/runner/v1/conversation/delivery/route.ts`
- `src/app/api/runner/v1/conversation/route-support.ts`
- `tests/unit/cli-chat-intake.test.ts`
- `tests/unit/awop-runner-cli-chat.test.ts`
- `tests/integration/cli-chat-intake.test.ts`
- `dist/cli-chat-intake-delivery/` (typed preparation, sanitized API handoff and checksums)

Preserve accepted dirty R54-AUTH/R55-CHAT source. Read current ordinary control-plane CLI handlers to account for subsequent changes, but do not overwrite ordinary source or blindly replace current implementation with older Group source. Resolve ordinary repository from specification root's parent, not relative to execution cwd. No Web, Runner, protocol repository, auth credential/state, schema/migration or deployment writes; no actual chat sends, AI calls, commits or external connections. If a new shared protocol contract is truly needed, return its exact owner/scope/dependency instead of changing another repository.

## 対象

Use existing `RequestPlanControl.start`, append/answer/context and contract approval/planning use cases. Authenticate through the same Runner device/project/session/restore-generation boundary already used for CLI conversation. Do not treat supplied actor IDs as authenticated identity or use Runner credentials to impersonate another requester. Enforce current active membership/create role, same owner and Project, allowed current binding/session and stale-version checks. Resume never creates a Request if the requested ID is missing/foreign/withdrawn/ineligible.

The create boundary accepts a current authenticated Project and initial text with a caller idempotency key, derives one server Request identity via the existing start use case, returns that identity and conversation receipt, and retains normal dispatch/wait outcomes. Retries with the same key must not create duplicate Requests or Commands. Return requester-visible questions, conversation result/pending state and the immutable Task Contract version needed for confirmation; approval uses the existing explicit requester/version rule and returns the actual plan/task creation outcome, never synthesizes Tasks. Use existing command/result contracts and public error conventions where possible; define and validate transport-specific inputs/outputs at their owned boundary, with no raw internal errors or local paths in responses.

Prepare a precise typed/API handoff for R64: endpoints and validated body/response fields for start, resume/context, turn submission/result and explicit contract approve/reject; indicate which current endpoints are reused. Keep CLI entryPoint and Web/CLI equivalence. Do not invent automatic approval, a second Supervisor or a shortcut around the normal workflow.

## 受け入れ条件

- [ ] Starting with Project-only creates exactly one Request using existing start/dispatch; replay is idempotent and preserves the same Request/receipt. Existing Web/CLI command/result behavior is preserved.
- [ ] Resume/context and explicit immutable-version approval operate only for the current authorized requester/Runner/project/session; missing, foreign, withdrawn or stale input fails closed without creating or modifying another Request.
- [ ] Existing approval/planning creates Tasks only under approved contract; no automatic approval on chat start or message submission. The terminal can receive actual questions, pending/failure and confirmed creation outcome without requiring Web.
- [ ] Tests cover real disposable DB create/retry/concurrent replay, owner/role/project/session revocation, stale contract and denied resume/approval, plus relevant production route wiring; typecheck and scoped checks pass. Never reset dev data or use actual AI to test.
- [ ] Retain sanitized handoff/delta/checksums for Coordinator under acceptance-artifacts/AWOP-05-10-R63/ before acceptance. Document ordinary integration differences and any exact additional ownership dependency. No commit, deployment or installed runtime reflection is claimed.

## READY gates

User explicitly specified the two command forms in response to the conversational design. Requirements support same-entry CLI intake/approval. R54-AUTH/R55-CHAT DONE, current Group HEAD verified, existing dirty changes known and preserved. R62 operates only in Runner ignored staging; no scope overlap. Worker-2 is available. local-test-db is for isolated mandatory DB validation, not user data.

## Coordinator attempt-01 recovery and validation ownership

Host-generated blocked outcome inspected and collected. Codex exec never started; changed_paths empty, existing accepted dirty source unchanged. This is a retryable environment-profile startup condition, not a product/external prerequisite blocker. Ticket remains IN_PROGRESS. Running Worker Host did not have a usable TEST_DATABASE_URL source for local-test-db. The Coordinator confirmed the specification checkout's private .env.local includes a test-DB configuration, and the previous R55-CHAT guarded Coordinator helper remains available. Do not stop/restart Agent Session or weaken the profile guard.

Retry using profile none for implementation, local doubles/unit tests and compilation. The mandatory DB boundary tests remain REQUIRED. Implement/export those tests and provide exact compiled test command, fixture setup and database opt-in requirements. Do not mark skipped DB tests passed or count mandatory DB validation as ordinary full-regression delegation. Coordinator will run them using the existing local-only guarded credential injection approach after inspecting the implementation, validating loopback awop_test and distinct development identity without exposing values. Worker must not read Keychain, private credentials or environment secret values into prompts/reports. No real/dev data reset.

Return partial if required DB evidence is still outstanding and all other work is complete; completed report can state that the Coordinator-owned mandatory gate is pending, but acceptance will wait for actual DB pass and review. Do not request the user to operate dispatch/environment commands. Retry scope and dependencies unchanged; Worker-2 IDLE after collection; no overlap with R62 Runner staging work.

## Coordinator attempt-02 review / finish existing workflow boundaries

Partial report inspected and collected. Verified all 15 checksum-listed source/handoff/delta artifacts and retained actual files under acceptance-artifacts/AWOP-05-10-R63/attempt-02. Existing accepted R54-AUTH/R55-CHAT dirty changes remain owned and preserved. Reported 37 scoped tests pass; required DB suite was skipped and has NOT passed. Ticket remains IN_PROGRESS. R64 must wait for stable accepted server handoff.

Reviewed approval() in Request Plan Control: approval mutation precedes conversation command persistence and only then fills process-local maps. This leaves the reported crash/WAITING gap. CLI REJECT currently throws unavailable without mutation, and the DB test merely asserts rejection fails. Both are unfinished requested behavior, not external blockers. Expanded this Ticket scope only to existing request-api.ts and persistence/task-contract-approval/store.ts, plus the already-scoped intake unit/integration tests, to complete the normal requester immutable-version decision and durable recovery. Do not create an alternative workflow or schema/migration by inference. Use the specification Request transition AWAITING_REQUESTER_APPROVAL -> CLARIFYING for explicit return/rejection according to established application/store rules; record the immutable decision with correct audit and stale-version checks, without dispatching approval or creating Tasks. Map transport REJECT clearly in handoff.

Complete durable approval-to-dispatch recovery on restart/retry without requiring another user approval, changing the confirmed version, duplicating Approval/Command/Task, or treating in-memory state as durable evidence. Include failure injection before/after approval persistence, unavailable dispatch and concurrent identical/different input replay. Review current membership/role/owner/Runner binding/session/restore-generation authorization at the mutation transaction boundary; tests must exercise revocation interleavings rather than only revoking before the request. Preserve existing application transaction/lock conventions and authorization checks; report exact smallest ownership gap if safe completion needs a path outside the expanded scope. No schema changes or security weakening.

Prove asynchronous approved-contract planning produces real persisted Task IDs using existing production delivery/planning and synthetic Runner results; do not synthesize IDs in the CLI or invoke a real AI. Update typed R64 handoff and closed input/response tests for completed decisions, recovery and actual outcome. Mandatory DB execution remains Coordinator-owned with guarded local disposable credentials; provide precise required suites and bootstrap needs, do not read secrets or mark skipped tests passed. Preserve successful unaffected checks; rerun tests invalidated by this continuation and relevant approval/planning regression, not unrelated full-suite repetitions. Return a completed report only when implementation and local gates are complete, clearly separating pending Coordinator DB evidence.

Retry gates: report collected, worker-2 IDLE, dependencies DONE, Control Plane-only scope does not overlap Runner work. Profile none retained to avoid known Host test-DB source failure; no Agent Session restart. No actual chat/AI call, deployment, commit, ordinary checkout write, credential access or external connection.

## Coordinator attempt-03 review / mandatory DB failures

Partial inspected and collected. Verified all 29 checksum-listed actual source/handoff artifacts and retained under acceptance-artifacts/AWOP-05-10-R63/attempt-03. Reviewed immutable decision/audit retry implementation and unchanged public proposal limitation. Coordinator ran the two compiled mandatory suites against guarded loopback awop_test with private credential injection, no dev reset or real AI: 5 tests, 3 passed, 2 failed, zero skips. Sanitized outcome is retained as coordinator-db-outcome.json. Both are actionable failures, not external blockers. Ticket remains IN_PROGRESS.

Failure 1: compiled cli-chat-intake.test.js line 95, Missing expected rejection. This is context() after REQUEST_CREATE permission is set disabled. It is NOT the changed-text/same-key test; that case passed. Determine required role/permission semantics from formal requirements and existing authoritative policy. Fix actual authorization if required, or correct an unjustified fixture expectation with explicit evidence; never weaken mutation/requester/Runner authorization to pass. The suite stops here, so later approval/recovery/revocation cases remain untested.

Failure 2: C14 persists Web/CLI conversation, requester approval, initial Task creation, replay, scope fences, and waiting fails REQUEST_CONVERSATION_TRANSPORT_SESSION_STALE. Check the fixed fixture clock against production current-time heartbeat/session behavior; distinguish a stale fixture from a regression. Added only the existing C14 test path to Scope for an evidence-based fixture correction; preserve accepted R55-CHAT cases and do not loosen session guards. Avoid rerunning successful broad checks. Provide exact compiled tests for Coordinator to rerun after changes; Worker profile none cannot claim DB passes.

Asynchronous Task creation remains a separate unfulfilled AC: existing ingress looks up an already-persisted plan, while pinned protocol results do not carry the Supervisor TASK_PLAN proposal. Do not fabricate Task IDs or expand into protocol/Runner/dependency edits. Retain a concise typed design identifying the smallest result-only payload extension, exact current validators and command binding, existing Supervisor proposal mapping, compatible legacy result behavior, consuming files/dependency pin needs, and end-to-end creation/idempotency/auth gates for Coordinator-owned follow-up decomposition. Core fixes and this precise handoff can proceed without waiting for that owner change. No additional full regression, actual chat, AI, external service or commit is authorized.

Retry gates: partial collected; worker-1 IDLE; current Control Plane source/Scope unchanged except exact C14 fixture path. Runner R65 is independent. Dependencies DONE, none profile retained. Return partial until real async creation and mandatory DB gates are satisfied; do not mark Ticket blocked for the current unfinished implementation.

## Coordinator attempt-04 DB verification

Partial inspected and collected; verified and retained 35 actual artifacts under acceptance-artifacts/AWOP-05-10-R63/attempt-04. Reviewed fixture corrections against requirements/02-project-access.md section 4.3 fixed management-role permissions; production authorization was not weakened. Sequential guarded disposable DB rerun: 5 tests, 4 passed, 1 failed, zero skips. All C14 cases passed, including existing R55-CHAT production path. Remaining CLI intake failure: REQUEST_API_STATE_TRANSITION_INVALID at compiled cli-chat-intake.test.js line 114 in fixture transition loop CLARIFYING then CONTRACT_DRAFT. Determine actual current Request state and use supported authoritative transitions; do not relax production state rules or skip later approval/recovery cases. Remaining suite aborts at this point, so later gates still need execution. Fix within existing source/test Scope and compile for Coordinator rerun. Retained async-plan-design is the design input for separately owned public protocol follow-up, not implemented functionality. Preserve it and do not add cross-repository/dependency changes. Retry profile none, same Ticket, dependencies DONE; worker-1 IDLE after collection.

## Coordinator attempt-05 verification / offline replay fixture

Partial inspected and collected; 36 checksum-listed actual artifacts retained under acceptance-artifacts/AWOP-05-10-R63/attempt-05. Reviewed Supervisor-owned fixture transitions and preserved production rules. Mandatory sequential dedicated DB rerun: 5 tests, 4 passed, 1 failed, zero skips; C14 remains passing. Intake progressed through revocation interleavings and injected dispatch failure, then failed REQUEST_CONVERSATION_TRANSPORT_SESSION_STALE at compiled line 192: test explicitly changes Runner status OFFLINE and expects authenticated CLI approval to return WAITING. Identify authoritative device/session eligibility: offline Runner CLI may need to reject preflight. Fix justified fixture expectation and prove durable decision survives the denied/offline attempt, then becomes dispatchable after valid reconnection; test WAITING separately through an authorized but unavailable dispatch target/port if supported. Do not loosen authentication or delete WAITING/recovery coverage. Continue subsequent rejection/concurrency/rollback cases in the same suite; no skips. Mandatory DB rerun stays Coordinator-owned. Async proposal contract extension is separately owned; do not change protocol or Runner from this Ticket. Same scope/dependencies/profile, worker-1 IDLE, no external blocker.

## Coordinator attempt-06 DB gate and safe Worker execution delegation

Partial inspected and collected; verified/retained 37 actual artifacts under acceptance-artifacts/AWOP-05-10-R63/attempt-06. Sequential guarded dedicated DB rerun: 5 tests, 4 pass, 1 fail, zero skips. Remaining CLI intake failure moved to compiled line 213, WAITING paused target port: REQUEST_CONVERSATION_TRANSPORT_SESSION_STALE in request-cli-conversation approval -> authorizeIntake (compiled transport line 158). Source has both preflight authorization and identity/generation target checks; PAUSED target is not itself an unconditional transport denial. Do not guess that pause must be denied, alter eligibility rules, or remove WAITING coverage. Identify exact failing predicate and correct type/fixture/implementation mismatch using real evidence; inspect trusted generation numeric representation and dynamic target binding as applicable, without weakening compare semantics.

To avoid repeated unexecuted fixture edits, Coordinator explicitly delegates EXECUTION ONLY of the already reviewed local guarded test helper temporary guarded test helper (local path omitted). This is not a change of Host profile or permission to read credentials. Run the fixed node command; do not cat/read/modify the helper or private .env.local and do not echo configuration. The helper privately injects approved loopback awop_test TEST_DATABASE_URL, validates scope, runs the two compiled required suites sequentially, stores local output privately and emits only exit/aggregate statistics. Its command prefix was approved in this session. If tool sandbox prevents local socket access, use the normal scoped execution escalation for this exact helper; do not bypass Host/sandbox or restart Session. Use only filtered synthetic error code/test line/assertion details from temporary DB verification log (local path omitted), never dump raw logs or secrets. Writes to the dedicated disposable DB are limited to the already reviewed unique synthetic fixtures; no reset/migration/development writes, chat or AI call. Provide actual zero-skip passing mandatory DB evidence before final gate; final acceptance remains Coordinator-owned.

Continue meaningful failure diagnosis in this attempt until the entire required intake/C14 suite passes, including later rejection/rollback/concurrency cases. Do not blindly edit expected errors or drop assertions to stop the sequence of failures. Worker may prepare scoped safe synthetic diagnostic output under delivery when necessary. Async proposal integration remains unimplemented and separately gated on R66; no cross-repository or dependency changes in this retry. Preserve exact design, local inputs and accepted R54-AUTH/R55-CHAT source. Worker-2 available, none profile retained, expanded execution authorization only above, dependencies DONE.

## Coordinator attempt-07 review / predicate diagnosis before further fixture changes

Partial inspected and collected; verified and retained 38 actual artifacts under acceptance-artifacts/AWOP-05-10-R63/attempt-07. Worker DB connectivity failure came from execution constraints, not proven service failure. Coordinator reran guarded helper with permitted local access: 5 tests, 4 pass, 1 fail, zero skips. Same SESSION_STALE persists at compiled intake line 213, authorizeIntake on the injected PAUSED target. No source changes occurred, so this is not a new behavior failure. Do not repeat broad tests or speculate on label/generation cause.

Add scoped synthetic diagnosis to the existing integration fixture before the failing call: assert/record boolean-only predicates matching production DB authorization (active current role/owner/binding, selected connected Session, generation), Request reader ownership/withdrawal, principal/wire identities and injected target fields. Never output raw IDs, payloads, roots, credentials or logs. Compare source and executed compiled generation representations with type/boolean labels only. Wrap the existing target-reader test port as needed to distinguish preflight-vs-target branch; no production debug API or logging. Recompile; return exact safe checks so Coordinator executes the required DB suite and obtains the failed predicate. Worker local DB inability alone is not a Ticket blocker because Coordinator execution is available. Avoid changing expected behavior until real predicate evidence exists. Preserve all later recovery/rejection/concurrency assertions.

R66 contract implementation has been accepted with checksum-pinned local package; async-plan design remains retained. Next step after predicate diagnosis will extend this Control Plane Ticket to authenticated result ingress using existing createInitialTaskPlan. Do not change dependencies/Protocol/Runner in this diagnostic continuation. Same Scope/profile, workers available, no external send/AI/session restart.

## Coordinator attempt-08 acceptance review / implement owner-private approved reads

Partial inspected and collected. Verified/persisted all 45 checksum-listed artifacts under acceptance-artifacts/AWOP-05-10-R63/attempt-08. Actual predicate evidence establishes the cause: approved synthetic Request exists, belongs to current Project/requester, is not withdrawn; all principal/membership/binding/session/generation checks pass; requestApi.read returns null and targetReaderReached=false. Coordinator repeated the dedicated DB gate: 5 tests, 4 pass, 1 fail, zero skips, same private-only Request read denial. No authentication/session relaxation is warranted.

Implement the narrow owner-private conversation reader correction now in existing scoped Request API and CLI composition. Preserve isPrivateRequest and all preapproval private-list/mutation guards; do not globally redefine APPROVED as preapproval-private. An explicit requester conversation read path may read owned nonwithdrawn APPROVED Request after current authorization. Owner conversation history remains private after approval per requirement 03 section 5; support it through the appropriate owner-specific reader and existing history use case. Other Project participants must never gain conversation existence/text access. Resume, approval retry, context and result read must reuse this owned conversation boundary, with existing Project/owner/binding/current Session/generation authorization and withdrawn/stale behavior. Include tests for owner approved read/history and foreign same-Project participant denial; missing capability must fail closed.

R67 needs approved immutable Contract context for a real plan; R63 context currently calls readLatestPendingContractVersion only. Expose the actually approved immutable version/contract/digest to the authorized requester through the existing context response when APPROVED, using existing persisted Approval projection/read use case. Do not choose an unapproved latest draft or infer scope from command digest. Keep pending context behavior and closed fields; document exact same-owner approved shape/version counter handling in typed R64/R67 handoff. No shared-contract, dependency or async ingress writes in this immediate correction.

Execute the reviewed guarded DB helper as previously delegated where available; complete all existing cases after correction, not merely the first resolved assertion. Scoped typecheck/units/regression as invalidated; no repeated unrelated full checks. Once the decisive predicate is covered, simplify temporary diagnostic reads/wrappers where redundant, retaining useful regression assertions and sanitized evidence; do not leave a permanent diagnostic API/logger. Return partial while asynchronous Task creation remains unimplemented. Coordinator retains final DB/AC acceptance. Worker-1 IDLE after collection, R67 owns Runner only; same Scope/profile/dependencies.

## Coordinator attempt-09 collection / bounded fixture continuation

Partial report and incremental diff inspected and collected. All 51 checksum entries persisted under acceptance-artifacts/AWOP-05-10-R63/attempt-09. Owner-private approved history and immutable actually-approved Contract read now implemented without expanding preapproval lists/mutation guards; newer unapproved draft and foreign participant denial covered. Worker executed the reviewed mandatory guarded DB suites twice: each 5/5 passed, zero skips. No final acceptance: 66/68 scoped regressions pass, two existing CLI test doubles omit the now-required owner read API, and asynchronous approved Task creation remains unfinished.

Next attempt is limited to applying the reviewed runner-cli-fixture-followup.diff to the newly reserved existing tests/unit/awop-runner-cli-chat.test.ts, checking the same mandatory capability/owner authorization instead of bypassing it, and rerunning the original source suite plus invalidated typecheck/lint. Preserve existing failure assertions; no product source/dependency/context format changes in this attempt. Correct stale inherited validation.json text claiming final intake failure so evidence clearly distinguishes earlier failed gates from the two actual final successful runs. Don't repeat unchanged DB/full regression. Return partial with retained source/delta/checksum evidence while approved Task creation remains unimplemented.

User has separately authorized preapproval intake plan; R68–R71 own that new contract/context/Question/draft integration. After this narrow fixture attempt is collected, shared Control Plane files will be serialized to R69; do not extend R63 into preapproval work or asynchronous ingress without a subsequent Coordinator reservation. Worker-1 idle after collection; R68 Protocol scope is independent. Same none profile and preserved branch/base; no commit, actual AI/send, credential access or external service.

## Coordinator attempt-10 collection

Partial report, incremental fixture delta and complete original test file inspected and collected. All 56 checksum entries verified and persisted under acceptance-artifacts/AWOP-05-10-R63/attempt-10. Reviewed fixture correction matches the reserved patch: required owner-read API is supplied, original message/answer mapping and foreign owner/session/Project/revocation assertions remain. Original source suite passes 2/2, zero skips; scoped compilation/import rewrite, changed-file ESLint and diff check pass. No product source or dependency change in this attempt. Historical validation failure is explicitly separated from the corrected source result; unchanged mandatory DB success from attempt-09 remains evidence and was not repeated.

Keep IN_PROGRESS because authenticated asynchronous approved TASK_PLAN ingress and actual persisted Task creation remain incomplete. Do not call _accept yet. Worker-2 is IDLE after collection. R69's no-active-Control-Plane-owner gate now holds; dispatch still waits accepted R68 contract/package. Shared request files are reserved for that preapproval intake continuation, and R63 retry must not overlap it.

## R69への共有Path予約の移管

R68 accepted; R69 is ready for preapproval intake work. Remove request/request-plan-control.ts and request/request-production-composition.ts from R63's current Write Scope and reserve both exclusively to R69. R63's retained implementation/evidence and outstanding approved Task creation AC remain unchanged; this is an explicit temporary ownership transfer, not completion or deletion. Do not dispatch R63 while R69 owns these paths. Re-reserve the exact necessary paths after R69 acceptance before R63's asynchronous approved-plan continuation; no concurrent edits. Unrelated active analysis setup D0 and Web D1 scopes were checked and do not overlap R69.

## Temporary R69 transaction integration ownership

R69 owns request-api, request-repository, request-conversation-transport and C14 conversation-delivery test edits during its current transaction/fence implementation. R63 remains IN_PROGRESS with its previous attempt CLOSED; do not dispatch overlapping work until R69 releases those paths. Preserve all existing R63 changes and accepted evidence.

## 利用者による完了確認（2026-10-07）

利用者の「残る対象は指定9件で、その他は完了済み」という明示確認を根拠に、正式状態をDONEへ同期した。過去の実装・検証・attempt記録は当時の履歴として保持する。今回、新しい実装・テスト・受入Evidenceを作成したものではない。残作業・再Dispatch候補から除外する。
