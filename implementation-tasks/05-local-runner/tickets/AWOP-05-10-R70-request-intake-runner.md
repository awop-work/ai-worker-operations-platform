# AWOP-05-10-R70: Runner通常会話の構造化要件整理応答

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：557db1b51e6ab8f74e0c178a972464fa72b4502a
- 優先度：P1
- 見積もり：3人日
- 対応要件：requirements/03-request-contract.md §6.1–6.4、requirements/05-local-runner.md §8
- 依存：AWOP-05-10-R68（DONE）、AWOP-05-10-R65（DONE）

## 目的

Runner通常会話の構造化要件整理応答。承認済み実装計画のローカル実装・検証を担当する。

## Write Scope

- `src/runtime/request-intake-conversation.ts`
- `src/runtime/cli-adapters/local-cli-adapter.ts`
- `src/runtime/cli-adapters/runner-owner-cli-composition.ts`
- `src/runtime/runner-conversation-production-host.ts`
- `src/runtime/remote-cancel-production-host.ts`
- `src/runtime/runner-conversation.ts`
- `tests/unit/request-intake-conversation.test.ts`
- `tests/fixtures/request-intake-provider.ts`
- `tests/unit/installed-conversation-cli-supervisor.test.ts`
- `tests/integration/awop-09-21-c3-runner-conversation.test.ts`
- `dist/request-intake-runner-delivery/`

## 根拠と境界

User explicitly requested implementation of docs/superpowers/plans/2026-10-05-request-intake-conversation.md. Read that plan, its linked approved design and requirements/03-request-contract.md sections 6.1–6.4. Formal Tickets are execution/progress authority. Preserve all inherited dirty source; capture incremental before/after evidence, never reset or overwrite ordinary checkout. No actual chat send/replay, external AI/network fetch, dev DB reset, schema migration, commit/push, publication, notarization, app install/restart or credential disclosure. Local synthetic processes and guarded dedicated test DB only. Maintain Secret Scanner, readonly execution, authorization/session/generation and explicit human approval. Existing approved-plan R66/R67/R63 continuation is separate; never claim this preapproval flow creates Tasks.

Read relevant owned repository AGENTS and workflow skills; use TypeScript source, focused behavioral tests, scoped typecheck/lint and diff checks. Retain real checksum-verified source, incremental patch, local package inputs and validation under the mapped delivery path; Coordinator persists them before acceptance. Do not use floating Protocol dependency or directly import another Runtime repository's source. Missing external prerequisites are distinct from partial implementation/test errors.

## 対象と検証

Implement plan Task 3 using accepted R68 DTO and R69 authenticated Command context. Use same Supervisor/provider, selected consent-owned repository root, readonly process and journal/delivery, no second AI classification call. Wrap ordinary message/answer only when valid intake context is present; old context-free commands retain legacy behavior. Prompt states semantic readiness/ambiguity/contradiction criteria from approved design, does not turn greetings into drafts or force needless user questions for inspectable facts. AI scope/identifiers cannot expand permission.

Parse bounded Codex final agent-message JSON and Claude final structured JSON with shared parser; separate reply text and decision, never treat free text/broken JSON as contract. Preserve R65 final-only secret/canonical relative-path checking over ALL transmitted fields, owner selection, stale session/stop/cancel and durable replay exactly-once provider execution. No progress/raw output in transport. Preserve accepted R66/R67 approved-plan prep; no concurrent R67 adapter ownership. Use checksum local union Protocol only in isolated validation copy; don't mutate linked source/deps, tracked pin/version or installed app.

Synthetic subprocess tests must exercise actual installed owner selection -> provider -> parse -> journal/HTTP delivery for greeting CONTINUE, deficient CLARIFYING, complete CONTRACT_DRAFT, answers/history/allowed refs; malformed/secret/absolute/escaping path/foreign/stale/stop/replay and legacy/R66 regression. Stub semantic outcomes are parser/wiring evidence, not real AI judgment measurement.

Trace both Web and CLI claimed normal messages: current Runner claim boundary historically permits Web and the prepared R67 CLI APPROVE exception only. Admit normal CLI message/answer claims only through the same authenticated delivery/context/owner/session fences required here, with positive and negative tests. A correct parser unreachable from installed CLI claims does not satisfy this Ticket. Don't broadly trust all CLI operations or weaken context-free legacy authorization.

## 受け入れ条件

- [x] Normal trusted intake commands return visible text plus validated actual provider decision through existing delivery/journal; legacy and approved operations preserved.
- [x] Input ownership/readonly/session/cancellation and final secret/path/schema checks apply to structured output; malformed/untrusted output safe-stops.
- [x] Synthetic process and installed composition tests, relevant regressions/typecheck pass; exact delta/package/evidence retained with no install or actual AI.

## 開始Gate

R68 accepted and R69 concrete ordered context/sequence/result handoff reviewed (fixed DTO/mock may support scoped implementation before R69 acceptance, but final acceptance waits server integration). No active R67 Runner attempt; reserve shared adapter files sequentially. Dependency pin/deployment remains separate; no silent enablement on unsupported old server.

## Coordinator READY gate and fixed server handoff

The R69 context handoff sub-gate is satisfied for scoped implementation using the accepted immutable R68 DTO and fixed synthetic Command fixtures. R69 final server acceptance is pending and remains mandatory for integrated acceptance; this does not enable deployed output. R68 archive SHA-256 was reverified: eb8aa7679fc6bfa20304fcb90369c0e40d809d0b0935d3fb28a3dbe9285243bf, at specification acceptance-artifacts/AWOP-05-10-R68/attempt-02/awop-protocol-0.1.0.tgz. Read its HANDOFF and public API. Union includes R66 approved-plan results.

Server appendMessage persists the current input exactly once, then supplies requestIntakeContext on normal REQUEST_MESSAGE/REQUEST_ANSWER payload. Context version 1 contains request identity/version/status/summary, zero-based ordered requester/supervisor conversation, conversationSequence, persisted unresolved question IDs and candidates, currentDraft and allowedRepositoryIds. First saved message is 0; empty allowlist permits CONTINUE/CLARIFYING only. Context is server-authored and identity-bound to enclosing Command. Runner preserves it unchanged in its prompt input and validates successful result with shared result-for-command parser; never echoes the full context as Result. A separate requestIntakeDecision belongs only on successful normal result. REQUEST_ANSWER result questionId must match the original Command. Exact journal replay retains the complete original SUCCEEDED result/decision and never creates a DUPLICATE envelope containing a decision; server owns durable idempotency and stale snapshot rejection. No API DTO change is needed to implement this producer.

R69 transaction implementation remains unaccepted; use fixed synthetic delivery/provider fixtures and preserve fail-closed behavior. R67 shared adapter and installed-test editing ownership is transferred here after its attempt-01 review closure. Its actual prepared artifact is retained in acceptance-artifacts/AWOP-05-10-R67/attempt-01; preserve the R66 approved-plan producer and existing R65 path/secret safeguards. Do not replace whole source trees with those artifacts. Group Runner branch/base verified at this Ticket's declared values; inherited dirty includes earlier package/README/provider work and must be preserved. No package pin/source dependency install into ordinary checkout.

Start full scoped implementation and the synthetic installed composition tests. Do not stop at package extraction. Readiness prompt must distinguish greeting/incomplete request/ready contract under the approved design. At no point do synthetic outputs authorize actual Tasks, execution, user message sends or real AI calls. Return actual source delta plus reproducible executable runtime evidence, not only type declaration overlay.

## Coordinator attempt-01 collection and focused corrections

Report collected as completed/REVIEW. All 1,997 delivered checksum entries verified and actual bytes retained under specification acceptance-artifacts/AWOP-05-10-R70/attempt-01; all seven changed source/test files match the retained source. Protocol archive matches accepted R68 SHA-256. Reviewed the incremental adapter, installed-host, journal and input/output boundaries. Reported 90 focused passes, final 40-case intake suite and separate 41-case R67 preparation regression are scoped evidence; R69/R71 server integration remains unverified. No deployment acceptance is implied.

Two corrections are required before local acceptance:

1. The consent-negative fixture increments its subprocess counter only AFTER asserting process.cwd() equals the originally consented root. When consent is removed, installed composition selects the fallback adapter/root; this assertion can fail before incrementing the counter. Thus SAFE_STOPPED plus count=0 does not establish that the provider was never launched. Make invocation observable before any fixture assertion and distinguish an allowed neutral, path-free conversation from forbidden use of a revoked repository root. Preserve required CONTINUE/CLARIFYING behavior with empty server allowlist; do not invent a blanket no-repository ban. Add a meaningful test proving a missing/revoked local consent cannot read the old root or transmit a repository-scoped draft. Verify the real invocation/cwd and resulting safety outcome, rather than relying on an incidental fixture failure. If this exposes a product defect, fix only the scoped root/consent boundary. Preserve current owner/session/cancellation and final field scanning.

2. The hand-written reproduce.mjs and JavaScript provider program strings are execution/fixture source, which the user requires to be TypeScript included in typechecking. Replace reproduction source with typed TypeScript plus a compiler configuration and use compiled output for execution. Put the new synthetic provider source in tests/fixtures/request-intake-provider.ts (now explicitly scoped; existing test compiler includes tests/**/*.ts). Avoid duplicating an untyped fixture script in strings; compiler-emitted JavaScript is allowed. Preserve prompt, argv, cwd, output, execution-count and cancellation checks. No external package fetch or real CLI call is required.

Run only the changed fixture/intake tests, reproduction typecheck/checksum verification and directly affected regression checks. Do not repeat the unrelated 41-case R67 preparation suite if its source/package is unchanged. Preserve attempt-01 artifacts, refresh exact source delta/checksums and executable handoff, and report actual failures/limitations. No DB execution, server/ordinary source changes, dependency pin changes, install/signing, commit/push or real AI. R69 continues independently with worker-1.

## Coordinator attempt-02 review and final handoff only

Partial report collected. The 4,008 current manifest entries were verified and retained as actual bytes under acceptance-artifacts/AWOP-05-10-R70/attempt-02/delivery; prior 1,997-file attempt-01 evidence remains preserved. Reviewed the typed provider fixture, neutral workspace invocation observations before assertions, actual root marker reads, and schema-valid draft guard mutation test. Missing/revoked consent permits neutral CONTINUE/CLARIFYING and rejects repository output/drafts; this fixes the earlier fixture false-positive without an empty-repository ban.

Coordinator ran ONLY the previously sandbox-denied C11 integration entry on the retained validation-copy with local Unix socket permission: tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.js, 6 passed, failed 0, skipped 0, cancelled 0. It uses synthetic local CLI processes and no external services. Evidence is acceptance-artifacts/AWOP-05-10-R70/attempt-02/coordinator-validation.json. Prior final 68 focused passes (including 50 intake cases), typechecks and fixture compilation remain applicable; no unrelated checks need repeating.

This retry is final handoff/report ONLY. Implementation, tests, dependencies and fixtures are read-only. Update delivery HANDOFF/validation/review and checksum metadata to reference Coordinator's six passing cases and remove the resolved local-socket restriction from current pending gates. Do not rerun DB, subprocess tests, R67 tests or compile unchanged source. Return completed if artifact/current-source parity still holds; keep actual R69/R71 server integration and deployed compatibility explicitly unverified. No ordinary reflection, install, source edits or external actions. Keep prior attempt evidence immutable. Final Coordinator acceptance remains separate.

## Coordinator attempt-03 collection

Collected as REVIEW / completed. Independently verified all 4,013 manifest entries before and after retaining the actual artifacts under `acceptance-artifacts/AWOP-05-10-R70/attempt-03/delivery/`. The retained SHA256SUMS digest is `9a03bd907d5099d3d17600b461e0394e4653fba1d4876a6b7a0e18a5d8528e6f`. All eight delivered source/test files match the current Group Runner source, validation copy and retained attempt-02 source. The Coordinator C11 evidence is byte-identical to the original persisted evidence; Runner `git diff --check` passed.

This attempt changes handoff metadata only. The prior 68 focused passes (including 50 intake cases), typechecks and Coordinator C11 six passes remain applicable without rerunning unchanged checks. No implementation correction or additional retry is requested. Keep the formal Ticket IN_PROGRESS and the completed attempt in REVIEW until the explicit R69 server acceptance gate is satisfied; R71 remains responsible for integrated flow validation. Real AI judgment, ordinary-source reflection and deployed compatibility remain unverified.

## Coordinator final acceptance review

R69 is now accepted with 23/23 dedicated DB cases, 21 focused runtime cases and 10 CI-discovery cases passing. Its actual normal Web/CLI context and successful result application match the fixed R70 handoff, including zero-based ordered history, exact answer identity, successful journal replay and immutable draft submission. The pending R69 server acceptance gate is therefore satisfied. Cross-process Runner/server/display verification remains the explicit R71 acceptance task; this does not claim that R71 has passed.

Reverified all 4,013 retained attempt-03 manifest entries, all eight current Runner source files against retained source, and accepted R68 package SHA-256. The local AC are satisfied by reviewed source and retained 68 focused passes plus Coordinator C11 six passes with no skipped cases. No source change since those checks, so no repeated tests are needed. Reviewed the existing adapter/installed-owner/journal boundaries, typed fixture and consent guard; no additional layer or permission broadening is required. No installed software, ordinary checkout, published dependency pin or real AI validation is included in acceptance.
