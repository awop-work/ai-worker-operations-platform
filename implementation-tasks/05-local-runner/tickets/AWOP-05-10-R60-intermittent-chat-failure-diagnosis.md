# AWOP-05-10-R60: Intermittent chat response failure diagnosis

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：557db1b51e6ab8f74e0c178a972464fa72b4502a
- 優先度：P1
- 見積もり：1人日
- 対応要件：requirements/05-local-runner.md §8、requirements/03-request-contract.md §5
- 依存：AWOP-05-10-R59（DONE）、AWOP-05-10-R56-CHAT（DONE）、AWOP-05-10-R58（DONE）

## 目的

The user reports replies sometimes arrive and sometimes do not. R59's isolated single live probe succeeded; actual Runner failures continue. Coordinator read local DB/journal: Runner AVAILABLE, intent ENABLED, connected current generation, heartbeat age about 5 seconds, one Project and Repository Binding, active credential and CODEX AVAILABLE. Of the latest 10 Commands, all were CLAIMED with Result APPLIED; seven returned SAFE_STOPPED/PAYLOAD_INVALID and three SUCCEEDED. The two latest Commands created at 2026-10-04T11:25:34.988Z and 11:25:35.535Z were received in the current session and both failed with PAYLOAD_INVALID. No new messages or AI prompts were sent for this check.

Compare these new successes/failures and prepare a concrete minimal diagnosis at the actual runtime boundary. Do not mistake R59's completed investigation for a resolved response failure.

## Write Scope

- `dist/intermittent-chat-diagnosis/`: ignored typed local helpers, synthetic fixtures, sanitized evidence and a reviewable runtime diagnostic proposal.

No product Source edits, ordinary checkout edits, installed App/runtime changes, settings, registration, journal or DB writes. Preserve existing accepted R56-CHAT and ordinary R58/Task-watch differences. R59 persistent acceptance artifacts are read-only inputs.

## Input and safety boundaries

Read necessary adapter/composition code from Group, ordinary Runner, R58 staging and installed compiled modules. Local Runner journal is only for relevant Command/Result correlation. Do not read credentials or Keychain. Local Codex records may be inspected only for sessions on 2026/10/04 whose first metadata cwd is the AWOP Runner state conversation-workspace; prioritize new sessions since 11:20Z. Never inspect unrelated Coordinator/Project conversations. A local typed helper may compare private text internally, but output only timestamps, enums, lengths, shape and candidate-presence booleans. Never include actual user/response/reasoning text, raw logs, paths, matching substrings or secrets in Worker prompt/report/evidence/fixtures. Use synthetic fixture content and include handwritten TypeScript helpers in typechecking.

Reuse R59 diagnostic observer and local doubles when useful. No real Codex/Claude execution, external AI send, chat post, replay, signing, publication or installation. The one-send R59 approval has been consumed and does not extend to this Ticket.

## Work

- Establish actual recent Command/journal/session correlation; repeated text alone is insufficient evidence.
- Compare input shape/context bytes/candidate flags, saved output shape/candidate flags, active build/cwd and context composition. Distinguish saved Codex session records from actual CLI stdout.
- If the precise cause is observable, return a minimal evidence-backed fix proposal only.
- Otherwise prepare the smallest concrete enum-only diagnostic proposal at the actual Runner catch boundary: exact composition points/files, internal code/stage and separate candidate flags, no raw output, public contract and safety checks unchanged. Include bounded local retention, owner boundaries, diagnostic failures not affecting conversation, scoped tests, local switch/rollback procedure and required permissions. Do not implement or deploy this product proposal.

## 受け入れ条件

- [x] Show sanitized recent success/failure correlation and precise limits without calling a hypothesis a fact.
- [x] Execute necessary local checks/typecheck with existing processing and distinguish saved records from stdout.
- [x] Return an evidence-backed minimal fix proposal or a reviewable actual-runtime diagnostic proposal that classifies the next failure; no raw output retention, weaker security or automatic replay.
- [x] Verify isolated scope and artifact checksums. Provide an artifact list for Coordinator persistence under acceptance-artifacts/AWOP-05-10-R60/ before acceptance.

## READY gates

Dependencies DONE, existing Group Branch/Base confirmed, R59 collected and accepted, workers IDLE. This ignored staging scope is non-overlapping. This attempt is local-only investigation and proposal; no external send or product behavior change. Coordinator reviews the concrete proposal before any product diagnostic implementation or application.

## Coordinator attempt-01 review / required correction

Completed report inspected and collected. Verified and persisted all 12 checksum-listed artifacts under acceptance-artifacts/AWOP-05-10-R60/attempt-01. Investigation remains IN_PROGRESS: the proposed actual-runtime diagnostic needs usable per-operation correlation before AC3 is acceptable.

1. Journal entry has command, restoreGeneration, result. Both command and result include operationId and idempotencyKey; result includes resultId. Lack of journal timestamp/session does not prevent an exact journal-to-server Command join by trusted identity. Do not conflate absent stdout/session correlation with absence of all usable Command identities. Revise evidence limits precisely. No raw identities need be output; use local opaque aliases or hash-based correlation if needed. Coordinator can provide local read-only DB correlation; Worker must not read credential stores or send external data.
2. Proposed FailureDiagnostic omits timestamp and operation correlation. Specify trusted timestamp plus validated operation identity or dedicated opaque attempt correlation established at the actual composition boundary, linked locally to the journal/Command without text. Use fixed allowlisted fields and document the privacy boundary. Otherwise concurrent or closely spaced sends will be ambiguous again. Include the exact observer threading through createInstalledConversationCliSupervisor / createRunnerOwnerCliSupervisor / createLocalCliAdapter as necessary, with source-verified function names and path ownership.
3. local-evidence.ts collectStrings(message.content) counts metadata type strings as message text; it joins distinct content blocks and does not preserve commentary/final phase. Correct to only supported actual text fields, independently tagged block shape and phase. Do not claim these are CLI stdout. Do not inspect or output system/developer/reasoning content. Recompute scoped sanitized evidence and checksums; no live send or raw-text output.
4. Keep the proposal minimal: required caught internal enum, coarse stage, candidate flags, correlation and bounded local sink; avoid unrelated UI settings/subsystems or rich metrics unless needed for diagnosis. No product implementation or installation. Clarify that a diagnostic proposal does not repair the response failures.

Retry gates unchanged: prior report collected, worker-1 IDLE, ignored investigation scope isolated, dependencies DONE. Return corrected proposal and evidence with scoped validation.

## Coordinator attempt-02 review and missing input supplied

Partial inspected and collected. Verified and retained all 12 checksum-listed artifacts under acceptance-artifacts/AWOP-05-10-R60/attempt-02. The revised proposal includes timestamp and opaque identity, verifies composition boundaries, and fixes content-block measurement. No root cause is claimed.

Coordinator performed a local read-only exact identity join for the current Runner and the seven Commands created from 2026-10-04T11:20Z through 11:26:30Z. All seven match exactly one journal entry by operationId and idempotencyKey; Result id/status/reason match exactly, all APPLIED. Five PAYLOAD_INVALID failures and two successes in this interval. Both newest Commands are exact matches and failures. Persisted sanitized rows and typed helper: acceptance-artifacts/AWOP-05-10-R60/coordinator-command-correlation.json and coordinator-command-correlation.mts, covered by coordinator-correlation-SHA256SUMS. Helper strict typecheck passed. No actual identity or text is emitted. No data changed or AI prompt sent. Initial restricted local DB access failed; approved local-only execution completed.

Worker can now read those persistent safe artifacts, verify checksum, correlate opaque aliases with current local evidence, and finish final evidence/proposal. Do not request raw identity values or credential access. Preserve the distinction: exact DB-to-journal correlation is established, CLI stdout/internal caught code remains missing. Use claimedAt/appliedAt only as bounds for matching recorded sessions; do not infer causal stdout or precise code from chronology. Return final local-only report, updated checksums and scoped verification. Product implementation/install/external send remain outside scope. Retry gates unchanged: prior partial collected, dependencies DONE, worker-1 IDLE, investigation-only scope isolated.

## Coordinator final acceptance

Attempt-03 completed inspected and collected. Reviewed actual corrected helper, synthetic adapter evidence, diagnostic proposal and exact identity joins. Verified all 13 checksum-listed artifacts and persisted them with SHA256SUMS under acceptance-artifacts/AWOP-05-10-R60/attempt-03. The copied correlation JSON exactly matches Coordinator input: all seven operations match one journal entry and identical applied Result, five failures and two successes. Product adapter hash remains unchanged; investigation scope is ignored staging only. Worker recorded successful helper/adapter compilation, local evidence generation, synthetic CLI doubles, repository typecheck and diff check. Coordinator diff check passed. No new AI execution, user-message replay or installation.

AC1: precise DB/journal correlation and saved-session temporal limits are documented, without a root-cause claim. AC2: corrected per-block text/phase measurement and synthetic branch observations are validated; saved records remain distinct from CLI stdout. AC3: source-reviewed composition points, catch timestamp/opaque operation correlation, enum/stage and separate candidate flags, bounded private local sink, non-interfering failure handling and rollback form a reviewable diagnostic proposal. This is a proposal, not an implemented fix. AC4: persistent artifacts, checksum and unchanged product source boundary confirmed.

Investigation/proposal scope complete. Intermittent response failures remain unresolved; actual-runtime enum observation still requires a separate implementation/application stage. No product change, commit, release or PR was made by this Ticket.
