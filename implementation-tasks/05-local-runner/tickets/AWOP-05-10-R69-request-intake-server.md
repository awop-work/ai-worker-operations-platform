# AWOP-05-10-R69: 通常会話から質問と契約ドラフトへの永続適用

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：e8dc2e2fd70670c87aa56df35f0c45c33550ba85
- 優先度：P1
- 見積もり：5人日
- 対応要件：requirements/03-request-contract.md §6.1–6.4、requirements/05-local-runner.md §8
- 依存：AWOP-05-10-R68（DONE）、R63 attempt-10 fixture correction snapshot gate（回収済み）

## 目的

通常会話から質問と契約ドラフトへの永続適用。承認済み実装計画のローカル実装・検証を担当する。

## Write Scope

- `.github/workflows/ci.yml`
- `scripts/quality/database-gate-test-paths.ts`
- `tests/unit/run-compiled-tests.test.ts`
- `tests/fixtures/request-intake-database.ts`
- `tests/unit/awop-05-10-r55-production-conversation.test.ts`
- `tests/integration/awop-09-21-c14/conversation-delivery.test.ts`
- `src/control-server/persistence/request-repository.ts`
- `src/control-server/request/request-api.ts`
- `src/control-server/runner-transport/request-conversation-transport.ts`
- `src/control-server/task-contract/task-contract-schema.ts`
- `src/control-server/request/clarifying-contract.ts`
- `src/control-server/request/request-intake-context.ts`
- `src/control-server/request/request-intake-result-ingress.ts`
- `src/control-server/request/request-conversation-store-contract.ts`
- `src/control-server/request/request-plan-control.ts`
- `src/control-server/request/request-production-composition.ts`
- `src/control-server/request/request-conversation-history.ts`
- `src/control-server/persistence/request-conversation-operation-repository.ts`
- `src/control-server/persistence/clarifying-question-repository.ts`
- `src/control-server/persistence/contract-draft/contract-draft-repository.ts`
- `src/control-server/persistence/task-contract-version/store.ts`
- `tests/unit/request-intake-context.test.ts`
- `tests/unit/request-intake-result-ingress.test.ts`
- `tests/integration/request-intake-conversation.test.ts`
- `tsconfig.control-plane-tests.json`
- `dist/request-intake-server-delivery/`

## 根拠と境界

User explicitly requested implementation of docs/superpowers/plans/2026-10-05-request-intake-conversation.md. Read that plan, its linked approved design and requirements/03-request-contract.md sections 6.1–6.4. Formal Tickets are execution/progress authority. Preserve all inherited dirty source; capture incremental before/after evidence, never reset or overwrite ordinary checkout. No actual chat send/replay, external AI/network fetch, dev DB reset, schema migration, commit/push, publication, notarization, app install/restart or credential disclosure. Local synthetic processes and guarded dedicated test DB only. Maintain Secret Scanner, readonly execution, authorization/session/generation and explicit human approval. Existing approved-plan R66/R67/R63 continuation is separate; never claim this preapproval flow creates Tasks.

Read relevant owned repository AGENTS and workflow skills; use TypeScript source, focused behavioral tests, scoped typecheck/lint and diff checks. Retain real checksum-verified source, incremental patch, local package inputs and validation under the mapped delivery path; Coordinator persists them before acceptance. Do not use floating Protocol dependency or directly import another Runtime repository's source. Missing external prerequisites are distinct from partial implementation/test errors.

## 対象と検証

Implement plan Tasks 2 and 4 plus server history portion of Task 5. Replace existing pure schema/Question modules with reexports from accepted R68; preserve imports and existing callers. Use checksum-accepted package only in isolated owned validation copy until immutable public consumer pin is separately authorized; production dependency changes are not implicit. Return exact incremental runtime delta and reproducible local union consumer build, not perpetual preparation or deployed functionality claims.

Server builds context from current owner-authorized preapproval Request, ordered user/AI messages, unresolved Questions, current draft and active Project/Repository bindings. No local absolute root or credential. Append current user message once then read snapshot; include validated message sequence so old response cannot overwrite later intent even when Request version unchanged. Private existence/history remains owner-only. Use production current ACTIVE membership/role/Runner/session/restore-generation checks, including rechecking before mutations.

Accept successful typed decision through existing result reservation and existing Supervisor Question/draft/submit validation. CONTINUE stores only visible text. CLARIFYING persists concrete Questions and proper states; answers resolve persisted IDs. CONTRACT_DRAFT validates references/scope/evidence, rejects unanswered questions or invalid current state, stores immutable version and submits to AWAITING_REQUESTER_APPROVAL through established transitions. No Task/Execution, fake receipts or autoapproval. Do not infer decisions from natural prose. Same transaction must cover state, Question resolution/insertion, draft/submit and durable result APPLIED, with normal lock ordering/concurrent-replay and crash recovery. If existing transaction APIs need another owned path, report exact small gap rather than weakening atomicity or editing schema.

Required dedicated DB tests: real production delivery from deficient request -> CLARIFYING/questions -> answer -> draft -> AWAITING_REQUESTER_APPROVAL; no Task/Execution. Deny foreign/project/role/session/generation/stale version/sequence and invalid contract/reference/unanswered questions. Inject persistence failure, rollback APPLIED and all mutations; same-result concurrent redelivery and recreated composition apply once. Legacy text-only is saved but does not advance workflow. Preserve R54-AUTH/R55-CHAT/R63 and R66 approved-plan boundaries. Worker provides exact compiled test entry and bootstrap; Coordinator reviews and privately injects guarded loopback awop_test credentials. Existing R63 helper executes its two exact suites only, not authorization for a new unreviewed command/script or credential reading.

## 受け入れ条件

- [x] Current authorized preapproval context reaches normal Web/CLI Commands with ordered history and sequence fence; foreign/revoked inputs disclose nothing.
- [x] Valid structured Questions and drafts persist atomically to requester approval waiting; legacy reply remains text-only and no Task/Execution or automatic approval occurs.
- [x] Required real dedicated DB lifecycle, rollback/concurrent/restart/idempotency, scope and stale/revoked cases pass with zero skips; scoped checks pass and source/package/evidence retained.

## 開始Gate

R68 accepted exact local shared contract/package. R63 fixture retry collected and no active Control Plane scope owner; R63 remains IN_PROGRESS for separate approved Task creation, and shared request files are serialized/reserved to R69 during this attempt. Runner R70 depends on accepted context DTO and concrete server handoff. Do not mark READY until these gates and precise source snapshot are confirmed.

## READY確認と固定入力

R68 attempt-02 DONE; consume specification acceptance-artifacts/AWOP-05-10-R68/attempt-02/awop-protocol-0.1.0.tgz, SHA256 eb8aa7679fc6bfa20304fcb90369c0e40d809d0b0935d3fb28a3dbe9285243bf. Confirm actual bytes and read adjacent HANDOFF/API/source before isolated consumer setup. This union includes R66 as well as corrected R68; current tracked consumer Git pin is unchanged and must not be represented as published compatibility.

R63 attempt-10 inspected/persisted/collected; corrected original CLI source fixture passes 2/2, prior mandatory DB evidence 5/5 remains. Shared request files have no active R63 attempt and are reserved here. Control Plane Group branch/base verified at the declared values; existing request/authentication/R54-AUTH/R55-CHAT/R63 and unrelated analysis/dashboard/repository differences must be preserved. Capture the starting dirty snapshot and return only incremental R69 delta. Worker available, none profile. Request/public-projection and mutation-private guards remain unchanged unless essential to this scoped preapproval flow; no generic authorization bypass.

Use zero-based conversation sequences consistent with existing storage/history. The sequence fence must detect new user input AND applicable history changes; history presentation reindexing must not accidentally grant stale response applicability. Verify snapshot/fence within mutation transaction with current identity/session/permissions, and explicitly define enough durable snapshot information using existing records to handle same Request version with later messages. Do not pretend Request version alone protects ordering. Empty Repository allowlist may continue/clarify, but no proposed Contract can gain scope from it. Supplied answer questionId must match exact stored Command/question; context identity fields and final parser rejection remain authoritative.

R68 prohibits decisions on DUPLICATE results. Exact structured successful result replay must preserve its original accepted content/result identity and use existing server durable idempotency rather than forcing a DUPLICATE decision envelope. Coordinate this behavior in the R70 handoff; do not change Protocol again by assumption. Legacy text-only results continue to display without workflow advancement. Typed synthetic lifecycle must include both Web and CLI command dispatch, first message sequence 0 and updated answer context without double-counting the input.

Return precise R70 Command/context/result/sequence and transaction handoff when established, plus compiled dedicated DB entry and safe fixture prerequisites. Prepare actual implementation in mapped source and local union build/test artifacts; Coordinator will review new DB helper/validation command and perform required private guarded DB execution. The existing R63 helper cannot run the new suite and its historical success is not evidence for R69. Final report remains partial if required DB execution/production binding is not verified. No runtime copy into ordinary checkout, deployed update, actual AI or user conversation send.

## Coordinator attempt-01 collection / finish the implementation

Partial report and actual delta inspected and collected. Four supplied checksums and both facade/source parity verified; actual package, extracted public API, source, starting snapshot and config retained under acceptance-artifacts/AWOP-05-10-R69/attempt-01 (61 files, Coordinator full retained checksum manifest). Package checksum matches accepted R68. Only two facades changed; declaration-overlay compilation and diff check pass. Context construction, structured result application and all mandatory lifecycle tests are still absent, so no AC is accepted and status stays IN_PROGRESS.

Continue full mapped Tasks 2 and 4 now. Do not stop after setup/reexports or return preparation-only completion. Existing transaction-bound Request, Question, draft and result reservation repositories are the implementation starting point; use the concrete production composition and typed transaction ports, preserve lock ordering and current authorization. Implement and test normal Web/CLI context with first saved sequence 0, owner-private history, answered/unanswered Questions, current draft and allowed Repository IDs; append input once and establish durable stale-history/sequence fence. Implement CONTINUE/CLARIFYING/CONTRACT_DRAFT atomic application through existing Supervisor validation/submit: only successful full persistence marks result APPLIED. No Task/Execution or autoapproval.

Replace broad export-star facades over the entire Runner API with the corresponding schema's existing explicit value/type exports. Each old import path must preserve only its prior Question or Contract public surface, without unrelated transport exports or duplicated validators. A declaration-only overlay does not verify executable consumer behavior: build/test an isolated owned consumer copy using the exact retained package runtime and actual compiled route/composition, without altering ordinary/tracked node_modules or dependency pins. Retain reproducible typed build/test configs and include new suites in the existing test compiler/CI collection; if required tsconfig path lies outside Scope, report precise need rather than omit the collection gate.

Add meaningful focused context/ingress tests and actual dedicated DB production lifecycle/rollback/concurrent/restart/stale-sequence/auth tests described above. Compile all new tests; provide exact command and safe fixture setup, no credential reads. Coordinator runs mandatory dedicated DB validation after reviewing the new entry and guarded helper; do not claim historical R63 tests cover it or skip cases to obtain success. Report a precise minimal extra transaction-owned path only if concrete implementation requires it, not a speculative architecture expansion. Preserve active D0 analysis/bootstrap paths and all prior dirty source; current Write Scope does not overlap D0/D1. Return true attempt-02 incremental delta, source/checksums and exact R70 handoff. No global test repetition, actual AI/send, install/pin publication, commit or external operation.

## Coordinator attempt-02 collection and continuation

Eight artifact checksums verified and actual files retained under acceptance-artifacts/AWOP-05-10-R69/attempt-02; partial report collected. Context and facade changes exist, but atomic ingress and executed new tests remain absent. No AC accepted. Editing ownership of tsconfig.control-plane-tests.json transferred from D0; preserve D0 test entries and keep analysis/bootstrap paths untouched.

Finish existing transaction-bound structured result application, not another preparation-only delivery. History presentation indexes alone are not durable fences: compare Command-bound snapshot with current history/questions/draft/allowlist and current Request version within the mutation transaction, rejecting later input and revoked authorization. Revalidate current Project/owner/member/Runner/session/generation, and enforce explicit context Project/Request consistency or prove existing production checks through behavioral tests. Preserve durable result idempotency and rollback; no Task/Execution or autoapproval.

Implement, compile and actually execute meaningful typed context/ingress tests; replace as-never dependency fakes with typed ports. Cover first sequence zero, history order, answer context, owner/project/session rejection. Register new unit and integration suites in existing test compiler while retaining D0 entries. Exercise an isolated consumer using actual accepted R68 runtime package, not only a declaration overlay. Provide required production DB lifecycle, stale-result, rollback, concurrent replay and recreated-composition tests plus exact entry for Coordinator guarded execution. Request only a concrete minimal extra transaction-owned path if necessary.

## Read Scope for transaction integration

- `src/control-server/persistence/request-repository.ts`
- `src/control-server/request/request-api.ts`
- `src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts`
- `src/control-server/request/supervisor/requester-runner-supervisor-contract.ts`
- `src/control-server/request/request-conversation-store-contract.ts`
- `tests/integration/awop-09-21-c14/conversation-delivery.test.ts`

## Coordinator attempt-03 review and transaction implementation

Report inspected and collected partial; all six supplied artifact checksums verified and retained under acceptance-artifacts/AWOP-05-10-R69/attempt-03. Actual ingress module is only a canonical JSON comparator; plan control still rejects every successful structured Decision as UNAVAILABLE. Two comparator unit cases and standalone Protocol parser import do not implement or validate the required workflow. This is incomplete implementation, not an external blocker.

Implement the transaction integration now. Existing concrete building blocks already exist: createTransactionBoundRequestRepository, createTransactionBoundClarifyingQuestionRepository, createTransactionBoundContractDraftRepository, createTransactionBoundTaskContractVersionStore. Inspect their interfaces and established Supervisor result validation before choosing the smallest integration. The conversation store saveResult currently starts its own transaction, so provide a narrow typed transaction-bound path for state/Questions/draft/submit plus the APPLIED result. The store contract path is now explicitly in Write Scope to expose the required typed capability. Avoid nesting independent transactions or saving APPLIED ahead of mutations. Build this in request-intake-result-ingress and wire production composition/plan control; do not keep the blanket structured-result rejection as the final behavior.

Place current membership/role/Runner/session/generation and Command snapshot validation inside that same transaction and preserve established lock ordering, exact replay, rollback and recovery behavior. Use meaningful real production fixtures and compile the dedicated DB tests as already specified. A successful path through CONTINUE, CLARIFYING and CONTRACT_DRAFT must actually reach AWAITING_REQUESTER_APPROVAL without Task/Execution. Preserve the R63 approved-plan path. Deliver the concrete R70 handoff with executed runtime consumer validation. Do not stop after another helper-only increment. If a specific missing transaction API requires an extra path, identify the exact existing function and small required signature rather than treating the entire implementation as blocked.

D0/D2 database validation and ordinary-source reflection are owned by the user conversation. Do not run their DB suites or alter their source/checksums. R69 owns its independent new fixture, but supplies the compiled entry for Coordinator review before any new DB execution.

## Coordinator attempt-04 review and next required delta

Attempt 4 was collected partial and its five changed source files plus SHA-256 manifest are retained at acceptance-artifacts/AWOP-05-10-R69/attempt-04. There is now transaction wiring, but no lifecycle tests were added and only the two comparator tests ran. The source is not accepted. Address the following concrete findings together with the mandatory tests, using small existing transaction-bound ports:

1. applyReservedResult reads processingToken from the current DB row and compares the row to that same value; the caller's reservation token never reaches the ingress. Thread the actual token returned by reserveResult through the internal transport handler and plan-control/store call. Reject a stale worker after lease expiry/reclaim; do not accept the replacement worker's current token on its behalf. Preserve completed exact replay. The narrow transport source path is now in Scope; no Protocol wire token exposure.
2. The transactional snapshot rebuild copies conversation and summary from the sent context and only compares aggregate row counts. Rebuild the same owner-scoped, successful applied-reply history from durable records in the transaction. The current count includes non-success normal results that the original reader excludes; do not scan every project's result or compare divergent histories. Check context Request/Project IDs explicitly.
3. Reads inside a READ COMMITTED transaction alone do not serialize revocation or message insertion. Establish a consistent existing lock/transaction boundary with authorization writers and appendConversationMessage (which currently does not lock the Request before its read and append). Recheck current membership/permission/Runner/session/generation and history under the protected mutation snapshot. Request API/repository paths are now available for the minimal shared lock fix; preserve all R63 CLI behaviors and keep lock order consistent with existing Project -> membership -> Runner -> Request paths.
4. Verify every allowed preapproval state, unresolved-answer resolution, draft save/submit, immutable version and required audit/reference/evidence validation through the existing production rules. The new ingress directly calls repositories and rejects CONTRACT_DRAFT status even though the accepted context permits it; prove required behavior and avoid silently bypassing established Supervisor validation. Map expected typed authorization/stale errors distinctly from retryable persistence failures instead of collapsing every error into STALE.
5. Implement the actual compiled production lifecycle and failure tests now: first saved sequence 0, Web and CLI, CONTINUE, CLARIFYING, answer, immutable draft/approval waiting with no Task/Execution; foreign/revoked/session/generation/stale history; persistence rollback; concurrent exact replay/recreated composition; expired/reclaimed reservation token. Preserve legacy text-only and R66/R63 paths. Use synthetic transports and a unique owned schema on guarded loopback awop_test; migrations only within that disposable schema, drop only that schema. Add no new product schema migration. Coordinator reviews the compiled DB entry and privately supplies environment after report; do not access secrets or run D0/D2 tests.

Prioritize runnable tests exposing the transaction behavior instead of another declaration-only check. Create an isolated runtime consumer using the checksum-accepted R68 package, compile actual production routes/composition and tests, and execute available non-DB tests. Retain the executable fixture, configs, incremental patch, final source, checksum and precise R70 handoff. No ordinary checkout reflection, public dependency pin, app install, real AI or external calls. D0-D2 are DONE and excluded.

## 検証

- [x] Execute relevant context/ingress/transport unit regression cases against accepted R68 runtime in an isolated consumer, with zero skipped cases.
- [x] Compile the real production dedicated-schema lifecycle, rollback, stale authorization/history, concurrent/restart/reclaimed-reservation tests and supply exact reviewed DB entry; Coordinator executes guarded DB validation.
- [x] Run scoped TypeScript, ESLint and diff checks, preserving final source/package/checksum artifacts and explicit unverified gates.

## Coordinator attempt-05 DB result and required correction

Partial report collected. All 1,180 manifest entries are verified and retained under acceptance-artifacts/AWOP-05-10-R69/attempt-05/delivery (including the relative sibling Protocol archive). Typed Coordinator bootstrap passed typecheck and executed only this suite inside its generated r69 schema on loopback awop_test; existing migrations were deployed there and only that schema was dropped. D0/D2 were not executed. See coordinator-db-validation.json beside delivery for sanitized evidence.

Actual DB result: 23 tests, 20 passed, 3 failed, 0 skipped/cancelled. Failing cases: (1) production WEB/CLI lifecycle fails while applying the answer's CONTRACT_DRAFT, (2) existing CONTRACT_DRAFT submission, (3) immutable-version failure test's final successful retry. All return REQUEST_PLAN_CONTROL_INPUT_INVALID from the RequestIntakeRejection mapping. Other authorization/history/token/replay/concurrency cases passed. Inspect the strict validateSupervisorProposalForServerAsync result at the end of ingress draft application: preserve its rejection reason/field in safe test diagnostics, identify why a valid persisted draft/version snapshot is rejected, and correct the actual contract/snapshot/reference integration. Do not disable strict validation, weaken production reference checks, autoapprove, remove cases or count this as completed.

The first native ESM test invocation failed before tests because application-session-runtime imports extensionless application-session. The existing node --import ./node_modules/jiti/lib/jiti-register.mjs hook with JITI_TSCONFIG_PATHS=false successfully runs the compiled production entry. Reflect that existing hook in the exact handoff/CI command; do not add an independent resolver or claim node --check is runtime validation.

The requested R55-CHAT unit fixture path is now in Write Scope. Repair its AVAILABLE fixture using realistic current intake/auth dependencies without bypassing new authorization, then execute the affected eight-case regression and relevant new units. Preserve R55-CHAT waiting behavior.

Hand-written build-consumer.py and guarded-db.mjs violate the user's TypeScript-only tooling/fixture rule. Replace them with typechecked TS source and generated JavaScript or direct TS execution supported by the current toolchain; preserve the exact isolated copy/package checks and safe private-output boundaries. Keep previous attempt artifacts immutable. The retained typed Coordinator helper is a reviewed private execution reference, not Worker authorization to read credentials or modify/execute it.

The new mandatory DB suite must be registered in actual CI execution, not only compiler includes. .github/workflows/ci.yml and tests/fixtures/request-intake-database.ts are scoped for the smallest typed bootstrap/CI connection using existing database setup/gate machinery. Do not add a Ticket-number npm command, modify shared action infrastructure without a concrete request, reset local/dev databases or publish dependency pins. Scope CI execution only to the new intake suite's owned temporary schema; clean only its generated schema. Ensure the bootstrap is typechecked and has zero-skip reporting. Retain all existing CI gates. Runtime dependency/pin integration remains R71/final delivery work.

Return corrected source, exact incremental patch, executable consumer, typechecked fixture/bootstrap/config, checksums and completed focused tests. Coordinator reruns the 23-case DB suite on the final source only after reviewing changes. Do not rerun D0/D2, unrelated full CI or read private env files. The three DB failures and R55-CHAT fixture are implementation/test corrections, not external blockers.

## Coordinator attempt-06 review and final CI correction

Collected partial. Verified all 1,791 artifact entries and retained actual files under `acceptance-artifacts/AWOP-05-10-R69/attempt-06/delivery/`; manifest SHA-256 is `d1e225f34d6a70cbcd1e0aa25592f2a4d33f2fb2da870ee90eb0b9bfcabd7e2b`. All eight changed source/config/test files match the current Group source. Reviewed the incremental patch: the transaction-bound immutable Version reader repairs strict Supervisor materialization without bypassing validation. Missing/foreign Version and scope refusal coverage remains. R55-CHAT current authorization fixture and all 21 reported focused passes, including R55-CHAT eight passes, are retained.

Coordinator reviewed and executed the final typed bootstrap `node compiled/tests/fixtures/request-intake-database.js compiled` in the isolated attempt-06 consumer, with privately injected guarded loopback awop_test input. All 23 cases passed, failed/skipped/cancelled/todo zero. Existing migrations were deployed only to the bootstrap-generated schema and its cleanup completed. The three prior draft failures are resolved. Sanitized evidence is `acceptance-artifacts/AWOP-05-10-R69/attempt-06/coordinator-db-validation.json`. No R2/D0/D2 tests, development DB, user messages or external AI were touched.

Finish ONLY the reported CI exclusion registration and final handoff. `scripts/quality/database-gate-test-paths.ts` and its existing `tests/unit/run-compiled-tests.test.ts` are now scoped for the smallest maintainable connection between the workflow-owned mandatory intake DB entry and ordinary-test exclusion discovery. Preserve existing gate registration, duplicate/path/missing-input fail-closed checks and ordinary Unit/non-DB Integration collection. Do not hide the suite from all execution: prove it is excluded from ordinary checks and remains explicitly run by the dedicated CI job using the reviewed bootstrap. Use a meaningful existing-runner regression and scoped typecheck/lint. Do not add another dependency or redesign the shared CI actions.

Keep product source, lifecycle test and DB bootstrap unchanged, preserve their checksums and reference the passing 23-case evidence rather than rerunning DB or unrelated suites. Refresh final handoff/checksums with the exact CI delta and previous validation ownership. Return completed once the remaining scoped checks and artifact parity pass. This is a local CI completion, not an external blocker. Actual pinned dependency integration and Runner/server integrated flow remain R71 responsibilities.

The user conversation owns all AWOP-09-19-C19-R2 Tickets and their map/read/analysis/persistence/Web scopes. Do not dispatch, collect, modify their artifacts or change server-bootstrap; preserve active sessions and their concurrent source changes. No ordinary-source reflection, commit/push, install or external action is authorized by this retry.

## Coordinator final acceptance review

Attempt-07 collected completed. Independently verified and retained all 18 manifest artifacts at `acceptance-artifacts/AWOP-05-10-R69/attempt-07/delivery/` (manifest SHA-256 `ccb68a7337b67dabebcb146ab0328965b57dfb1f66e5029e941ffafb7b41f6b0`). The three changed files match current source; the seven protected attempt-06 source/config/test files and copied Coordinator DB evidence are unchanged. Incremental patch reverse check and diff check pass. Reviewed CI discovery's narrowly added workflow registration, existing normalized path/duplicate/missing checks, actual-workflow collection regression and retained dedicated bootstrap execution. Worker regression evidence is 10/10, with three cases failing against the previous discovery source; scoped typecheck/lint passed.

All local AC are met by the retained production consumer, 21 focused runtime passes, 23/23 real dedicated DB passes and 10 CI-discovery regression passes, with zero skips. Previous DB evidence applies to unchanged product/fixture/bootstrap source. No DB repetition is needed. The source boundary remains Request conversation context, transaction-bound application and existing shared validation; no new product schema, authorization bypass or automatic approval. R71 owns Runner-to-server integration and display reads, using exact immutable local package inputs. Public dependency pin updates, ordinary reflection, real AI, release/install and remote CI are not claimed by this acceptance.
