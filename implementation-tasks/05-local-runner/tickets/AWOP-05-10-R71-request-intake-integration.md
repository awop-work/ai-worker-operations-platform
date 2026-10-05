# AWOP-05-10-R71: 要件整理会話の結合と表示の受入

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：e8dc2e2fd70670c87aa56df35f0c45c33550ba85
- 優先度：P1
- 見積もり：2人日
- 対応要件：requirements/03-request-contract.md §6.1–6.4、requirements/05-local-runner.md §8
- 依存：AWOP-05-10-R68、AWOP-05-10-R69、AWOP-05-10-R70

## 目的

要件整理会話の結合と表示の受入。承認済み実装計画のローカル実装・検証を担当する。

## Write Scope

- `tests/integration/request-intake-conversation.test.ts`
- `tests/unit/request-conversation-history.test.ts`
- `tests/fixtures/request-intake-runner-process.ts`
- `tsconfig.control-plane-tests.json`
- `src/control-server/request/request-conversation-history.ts`
- `dist/request-intake-integration-delivery/`

## 根拠と境界

User explicitly requested implementation of docs/superpowers/plans/2026-10-05-request-intake-conversation.md. Read that plan, its linked approved design and requirements/03-request-contract.md sections 6.1–6.4. Formal Tickets are execution/progress authority. Preserve all inherited dirty source; capture incremental before/after evidence, never reset or overwrite ordinary checkout. No actual chat send/replay, external AI/network fetch, dev DB reset, schema migration, commit/push, publication, notarization, app install/restart or credential disclosure. Local synthetic processes and guarded dedicated test DB only. Maintain Secret Scanner, readonly execution, authorization/session/generation and explicit human approval. Existing approved-plan R66/R67/R63 continuation is separate; never claim this preapproval flow creates Tasks.

Read relevant owned repository AGENTS and workflow skills; use TypeScript source, focused behavioral tests, scoped typecheck/lint and diff checks. Retain real checksum-verified source, incremental patch, local package inputs and validation under the mapped delivery path; Coordinator persists them before acceptance. Do not use floating Protocol dependency or directly import another Runtime repository's source. Missing external prerequisites are distinct from partial implementation/test errors.

## 対象と検証

Implement plan Task 5/final evidence on accepted local union consumer builds. Exercise real Runner synthetic subprocess with actual Control Plane production route/result reservation and dedicated test DB through deficient request -> saved Questions -> answer -> saved immutable draft -> requester approval waiting. Do not make semantic real-AI or installed/public dependency claims. No dev request resends or user mutation. Confirm history shows reply text once, existing question/draft endpoints expose correct objects and JSON never leaks into chat. Legacy/SAFE_STOPPED/malformed result must not display creation success. Preserve no Tasks/Executions before explicit approval; approved plan creation belongs R63/R67 and is out of this plan.

Read existing Web approval component/tests only; if a concrete new view contract needs modification, report exact Web path/test and reason for separate repository-owned follow-up rather than cross-repository editing. Existing production display read routes must be covered, no unnecessary UI change. Record final immutable local source/package checksum snapshots, all relevant typecheck/test/diff evidence and zero-skipped DB pass. Coordinator final structural/security review checks entire used path, not merely worker reports. Integration-only corrections within scope; other source fixes return to owner Ticket.

## 受け入れ条件

- [x] Real local production transport plus synthetic Runner and dedicated DB reaches approval waiting; ordered text/questions/draft are visible through existing reads, JSON is not exposed, and no Task/Execution created.
- [x] Negative legacy/invalid/failed delivery, stale/revoked and replay/rollback evidence covers the integrated snapshots without actual AI/user state mutation.
- [x] Necessary consumer/display/typechecks/tests pass, final source/package/evidence preserved; actual AI, published pins, signing/install/deployment limitations reported separately.

## 開始Gate

All three implementation Tickets accepted with retained matching packages/source; no active Control Plane shared scope. Reviewed exact dedicated DB helper/command and fixture boundaries before execution. Optional Web change must have its own formal owner Ticket if actually needed.

## Coordinator READY gate and integration inputs

R68, R69 and R70 are DONE. R69's completed attempt-07 and R70's completed attempt-03 are CLOSED after review; their shared conversation scopes are released. R2-D0 (map/read/analysis/persistence) and R2-D1 (Web project-maps) belong to the user conversation and are active on separate scopes. Do not dispatch/collect their Tickets, touch their artifacts, server-bootstrap or ordinary checkouts, or reset sessions. Preserve concurrent dirty source. This Ticket alone owns the minimal test-compiler registration needed for its existing history test and typed process fixture; preserve all earlier entries.

Verified immutable inputs retained in the specification repository:

- R68: `acceptance-artifacts/AWOP-05-10-R68/attempt-02/awop-protocol-0.1.0.tgz`, SHA-256 `eb8aa7679fc6bfa20304fcb90369c0e40d809d0b0935d3fb28a3dbe9285243bf`.
- R69: `acceptance-artifacts/AWOP-05-10-R69/attempt-06/delivery/` contains executable consumer/full source; manifest `d1e225f34d6a70cbcd1e0aa25592f2a4d33f2fb2da870ee90eb0b9bfcabd7e2b`. Its adjacent Coordinator DB evidence records 23/23 passing, zero skips and owned schema cleanup. `attempt-07/delivery/` contains the final CI delta, manifest `ccb68a7337b67dabebcb146ab0328965b57dfb1f66e5029e941ffafb7b41f6b0`; 10/10 discovery regressions and prior 21 runtime cases passed.
- R70: `acceptance-artifacts/AWOP-05-10-R70/attempt-03/delivery/`, manifest `9a03bd907d5099d3d17600b461e0394e4653fba1d4876a6b7a0e18a5d8528e6f`, 4,013 entries. Current eight Runner source files match retained source; 68 focused cases and six Coordinator C11 cases passed. Its source, compiled validation copy, typed provider fixture and package are available read-only inputs.

Read these handoffs and verify actual package/source bytes before use. Consume the same immutable local Protocol runtime in isolated local consumers, without changing public dependency pins. The earlier handoff's phrase "pinned dependency integration" means fixed local package inputs for this Ticket, not authorization to publish or alter tracked public pins. Do not directly import another Runtime repository's product source. Use its retained built runtime as an isolated process/artifact, with typed harness source and public wire DTOs; no duplication of product algorithms in mocks.

Implement a meaningful joined path: actual Control Plane production normal Web/CLI append/claim/result handling with existing auth/session/restore generation fences, actual R70 installed owner/provider adapter and journal using a synthetic provider subprocess, and persistent Question/draft/version application. Preserve R69's existing 23 cases. Add integrated assertions for ordered reply text once, persisted Question identity/answer, immutable draft/approval waiting and existing display reads, with no serialized decision JSON exposed and no Task/Execution. Cover meaningful integrated malformed/SAFE_STOPPED/legacy/replay behavior; reuse unchanged R69 negative/rollback evidence rather than duplicating every case. Do not replace Runner output with a manually constructed successful Result when claiming end-to-end coverage.

The existing `tests/fixtures/request-intake-database.ts` bootstrap is reviewed: privately supplied loopback awop_test input, only its generated unique schema, existing migrations only there, exact intake suite through Jiti, zero-skipped checks and cleanup. Worker does not read environment files or run DB. Compile the new fixture and integrated suite against retained runtimes, execute non-DB checks, and provide the exact expanded DB entry and all process/transport boundaries for Coordinator review before new DB execution. The dedicated CI job already runs the intake suite and ordinary checks exclude it; preserve that connection. Keep all synthetic filesystem/process data disposable and local; no actual CLI account/AI calls, external network, user chat replay or development data mutation.

Return actual incremental source/config/fixture changes, executable isolated inputs, checksums and scoped validation. If a concrete defect needs product paths outside this Scope, identify the exact owner/path and failing test; do not weaken guards or silently edit the other owner. No install/signing, ordinary reflection, commit/push or external operation.

## Coordinator attempt-01 DB review and focused retry

Collected partial. Verified all 2,186 artifact checksums and source parity, retained the executable handoff under `acceptance-artifacts/AWOP-05-10-R71/attempt-01/delivery/` (manifest SHA-256 `57c23ed5a4930b291ec514d4ac46c4543c7ab5d09f45b2d0147b7f6f2fc081f9`). Typed process fixture uses accepted compiled Runner entrypoints with disposable consent root and a synthetic provider. Reported non-DB 30 unit and 10 process cases pass. No local AC is accepted yet.

Coordinator ran the reviewed dedicated DB entry with private guarded loopback awop_test input. It failed. A separate diagnostic run in a new owned schema used the existing suite's required `r69_` schema naming rule, existing migrations and exact compiled 30-case entry: 25 passed, 5 failed, zero skipped/cancelled. Both owned schemas were dropped. The five failures are new cases 24–28; each reaches `display(f)` and gets 404 from a GET where 200 is asserted. The helper constructs `new Request("https://control.example.test/conversation")` without the synthetic session Cookie used in the existing successful Web POST fixture. Confirm the actual route/auth reason, add the appropriate authenticated GET fixture input and a negative check that unauthenticated reads stay private; change only test/fixture code if production behavior is correct. Do not weaken the real read authorization to make the test pass. Preserve all inherited 23 R69 cases and process coverage. Recompile affected tests and report the exact dedicated DB entry; Coordinator reruns after reviewing the corrected source.

The current Control Plane read projection emits successful Runner replies as ANSWER messages with synthetic reply IDs, while the Web `pendingQuestionId` helper selects a nonrequester QUESTION message's conversation ID. Persisted ClarifyingQuestion IDs are currently available through Runner context, not the Web read. The new CLI joined test therefore does not prove a Web-only clarification answer. Report exact minimal owner paths/response contract for a separate Control Plane and Web follow-up. Do not claim this AC complete through CLI-only evidence. No cross-repository source edit in this Ticket.

The CI dedicated suite currently lacks the fixed accepted R70 Runner executable input needed by the new process fixture. Preserve fail-closed mandatory coverage; do not mark CI green by skipping seven joined cases or fetching floating source. If a local-only input cannot be provided to remote CI until publication/commit, document the concrete release gate separately. Keep public pins unchanged. R2-D0/D1 belong to the user conversation; do not touch their scopes or sessions.

## Coordinator attempt-02 dedicated DB evidence

Collected partial. All 2,192 manifest entries and four scoped source/config files were verified; retained actual artifacts at `acceptance-artifacts/AWOP-05-10-R71/attempt-02/delivery/` (manifest SHA-256 `f9da7ecc7a65acdab9691acdbd4547a61b8273c8379903714af14c0ce22a5dbb`). The fix adds the synthetic session Cookie to the existing Web GET fixture and one unauthenticated-read denial case. Production auth and all inherited R69 cases are unchanged. Worker non-DB evidence: 30 unit, 10 synthetic process and the two-route auth read check passed.

Coordinator reviewed the corrected fixture and typed DB entry, then executed it with privately injected guarded loopback awop_test input. The suite ran in its generated disposable schema with existing migrations and owned cleanup: **31 passed, zero failed/skipped/cancelled/todo**. Sanitized evidence is `acceptance-artifacts/AWOP-05-10-R71/attempt-02/coordinator-db-validation.json`. The five prior authenticated display failures are resolved. Do not repeat this DB suite on the unchanged source.

This establishes the local Runner→Control Plane→saved Question/draft/approval waiting path for synthetic providers, plus the existing Browser display read when authenticated. Web-only answer selection remains unverified until R72 and R73 are accepted. Their fixed GET contract is `unresolvedQuestions` with durable ClarifyingQuestion IDs, separate from the conversation-message projection. Remote CI still lacks a fixed R70 executable input; no public pin or artifact publication was authorized by this local plan. Keep the formal Ticket IN_PROGRESS until those integration dependencies and final snapshot checks are resolved. No further R71 retry is needed solely to restate the passing DB result.

## Coordinator final acceptance evidence

R72の実GET・既存ANSWER専用DB 7件（失敗・skip 0）とR73のWeb画面統合36件（失敗0）を受け入れ、両Ticketのexact GET fixture byte parityおよびWeb API client解析を確認。R71の保持済みRunner→Control Plane合成process・専用DB 31件（失敗・skip 0）にWeb質問回答経路が接続された。R71の成功済みDB suiteは同一Snapshotで再実行していない。公開Protocol pin・remote CI用R70実行物は変更しておらず、remote CI green、実AI、native Browser、配布・署名・インストールは主張しない。これらはローカル計画外の後続工程。
