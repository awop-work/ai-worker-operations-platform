# AWOP-05-10-R65: Conversation reply relative-path boundary

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：557db1b51e6ab8f74e0c178a972464fa72b4502a
- 優先度：P1
- 見積もり：3人日
- 対応要件：requirements/05-local-runner.md §8、requirements/03-request-contract.md §6.1
- 依存：AWOP-05-10-R61（DONE）、AWOP-05-10-R62（DONE）

## 目的と承認済みDecision

User explicitly approved allowing only relative paths within the authorized execution directory, preventing other local paths and strictly maintaining secret protection. Preserve requirements that repository local roots and AI credentials never reach Control Server. No general absolute-path allowance or removal of secret checks is authorized. User's ordinary Web message failed in installed 0.1.29; private enum-only diagnostics showed STDOUT_CANDIDATE_CHECK, stdoutPathCandidate=true, stdoutSecretCandidate=false, input candidates=false, code SECRET_CANDIDATE. This identifies the rejection branch, not the exact offending text. Do not read or retain raw AI session/output to guess the path.

Current adapter checks raw stdout before outputParser, then also checks validated serialized final payload. The reviewed ordinary 0.1.29 candidate contains later final-payload checks absent from older Group code. Account for this integration difference explicitly and preserve accepted R56-CHAT/R61, ordinary task-watch/uninstall/authorization behavior. A synthetic progress-path example can establish false-positive behavior; it cannot prove the actual rejected path was progress metadata.

## Write Scope

- `src/runtime/cli-adapters/local-cli-adapter.ts`
- `src/runtime/cli-adapters/runner-owner-cli-composition.ts`
- `src/runtime/cli-adapters/conversation-path-boundary.ts` (only if a small focused module is needed)
- `src/runtime/runner-conversation-production-host.ts`
- `src/runtime/remote-cancel-production-host.ts`
- `src/runtime/conversation-failure-diagnostics.ts` (only stage semantics needed for changed boundary; retain fixed privacy contract)
- `tests/unit/conversation-path-boundary.test.ts`
- `tests/unit/conversation-failure-diagnostics.test.ts`
- `tests/unit/installed-conversation-cli-supervisor.test.ts`
- `tests/unit/awop-09-21-c3-runner-conversation.test.ts`
- `tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts`
- `tests/integration/awop-09-21-c3-runner-conversation.test.ts`
- `dist/conversation-relative-path-delivery/` (typed synthetic verification, incremental deltas, sanitized handoff and checksums)

Do not overwrite ordinary or installed source, reset dirty changes, modify protocol/Control Plane, package version, native UI, journal/schema, auth/registration, dependencies or release metadata. No commit, signing, install, restart, external connection, real AI invocation or chat send/replay. Read-only integration input: acceptance-artifacts/AWOP-05-10-R62/attempt-03/ordinary-source and actual ordinary sibling source. Preserve preparation inputs.

## 実装境界

Use existing selected repository authorization/binding and actual installed composition to establish a trusted execution-directory root. Neither AI output, user-supplied context, arbitrary claimed cwd nor a neutral conversation workspace may confer access to another repository. Inspect the current real workspace/binding ownership first. If no trusted repository execution root is available, do not infer permission; ordinary path-free responses must still work. Report a precise additional ownership requirement if needed instead of silently expanding Scope.

Only repository-contained relative path references may be returned. Absolute Unix/Windows/UNC paths, home expansion, file URIs and relative traversal outside the authorized directory remain disallowed. Check containment by path components/canonical filesystem boundaries, including existing symlink ancestors escaping root; reject ambiguous/unsafe references instead of substring-prefix permission checks. Do not enumerate or read unrelated files or upload local root. Preserve useful relative paths to prospective files when their existing ancestor stays within the authorized root. Handle text and structured final response references through one small owned boundary; do not build a general NLP path classifier or sanitizer that silently changes approved contract semantics.

Separate bounded local CLI progress/envelopes from the validated final response using the existing provider parser. Local progress remains local and must never be forwarded in response/error/journal/server evidence. A path in ignored progress alone must not stop an otherwise safe final response. Final response still requires strict schema/size/secret/path checks; malformed output or unsafe final payload remains fail-closed. Maintain existing secret detection, credentials/environment restrictions, cancellation, result mapping, observer exception isolation and idempotent journal handling. Do not allow arbitrary text merely because outputParser returned it or paths have been transformed. No absolute-path auto-conversion is required by this Ticket; allow only reviewed relative references as the user requested.

## 受け入れ条件

- [x] Actual installed conversation composition uses trusted authorized execution scope; normal path-free replies and contained repository-relative references pass. No path/secret/root is sent to server diagnostics or response metadata.
- [x] Final absolute/home/UNC/file-URI/outside traversal and symlink escape references are rejected, as are secrets regardless of accompanying safe path. No arbitrary cwd or foreign repository grants permission; unavailable trusted scope fails safely for path references.
- [x] Synthetic provider progress containing a local path plus safe final text succeeds without transmitting progress; a forbidden path/secret in final text fails. Existing malformed payload, limits, stop/cancel, owner/binding and journal duplicate behavior remain enforced.
- [x] Scoped meaningful unit and actual installed-composition integration tests cover the allow/deny boundary, Unix/Windows spellings, sibling-prefix and symlink escapes, prospective contained files, no trusted root, concurrent observations and secret combinations. Typecheck, affected regression and diff checks pass without real AI or user state changes.
- [x] Retain exact incremental source/test delta, ordinary integration differences, synthetic checks and checksums under dist delivery for Coordinator persistence to acceptance-artifacts/AWOP-05-10-R65/. Do not claim live incident repaired or installed availability.

## READY gates

User approved this narrow design. R61/R62 accepted; actual 0.1.29 failure branch and registration identity verified read-only. Runner Group branch/base and accepted dirty changes known. R63 currently owns Control Plane only; R64 remains BACKLOG waiting for R63, so no active Runner scope conflict. Fixed Worker Host available. Coordinator reviews implementation/security boundaries and validation before acceptance; any actual installation/release is a later gate.

## Coordinator attempt-01 security boundary review

Completed report inspected and collected; retained 25 checksum-verified actual delivery artifacts under acceptance-artifacts/AWOP-05-10-R65/attempt-01. Reviewed incremental patch, binding-owned scoped adapter and canonical ancestor checks. Coordinator synthetic check of compiled actual module found an AC gap: conversationPathsBlocked({text: "See `.env`"}) and `.gitignore` both return false with NO trusted execution root, whereas absolute and traversal references correctly return true. Current token filter misses hidden dotfile references. Test script and sanitized outcome retained alongside delivery. Not accepted; Ticket remains IN_PROGRESS.

Recognize explicit dotfile references through the same small owned path boundary and ensure unavailable/foreign/ambiguous trusted scope cannot authorize them. Verify contained dotfiles pass only with trusted root, outside symlink or traversal targets fail, and ordinary prose/version punctuation stays usable. Include quoted references and structured final strings; do not fix by general text suppression, allowing arbitrary cwd, or removing any secret guards. Review closely related explicit relative file-reference spellings for the same detection gap; keep scope narrow and document any intentional ambiguity. Add meaningful targeted cases and rerun affected boundary/installed composition checks, not unchanged broad tests. Preserve existing root and final-only safety improvements and incremental baseline artifacts. No product release/install/live AI yet. Retry worker-2 IDLE after collect, same branch/dependencies/scope, no Runner overlap.

## Coordinator final acceptance

Attempt-02 completed report and exact three-file retry patch reviewed and collected. Verified/persisted nine retry artifacts and retained prior 25 actual artifacts. Coordinator reran the original compiled synthetic boundary probe: .env and .gitignore now reject without trusted root, absolute/traversal checks stay blocked. Reviewed root resolution from one setup-consented current Project/Runner/Owner binding, neutral behavior for ambiguous/unavailable root, final-payload-only schema/size/secret/path checks, canonical ancestor/symlink checks and private diagnostic stage update. Scoped Worker evidence: 41 affected unit and 11 installed-composition/C3 integration cases passed, zero skips, both providers, typecheck/test compile/diff checks. Explicit path syntax is recognized; extensionless prose/numeric tokens remain documented ambiguity. No repository contents read by path checker; no public absolute-root allowance. Incremental ordinary-source integration patches retained for later reflection. Implementation accepted; installed 0.1.29 unchanged and live repair unverified. Whole-repository verification belongs to final integration gate.
