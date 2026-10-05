# AWOP-05-10-R68: 通常会話の要件整理共有契約

- 状態：DONE
- 所有Repository：awop-protocol
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：8b77771b9c94705b1474b14031d312f0714b24e6
- 優先度：P1
- 見積もり：3人日
- 対応要件：requirements/03-request-contract.md §6.1–6.4、requirements/05-local-runner.md §8
- 依存：AWOP-05-10-R66（DONE）

## 目的

通常会話の要件整理共有契約。承認済み実装計画のローカル実装・検証を担当する。

## Write Scope

- `runner-api/request-intake-contract.ts`
- `runner-api/task-contract-schema.ts`
- `runner-api/clarifying-contract.ts`
- `runner-api/runner-protocol-contract.ts`
- `runner-api/index.ts`
- `tests/request-intake-contract.test.ts`
- `tests/runner-protocol-contract.test.ts`
- `tests/task-contract-schema.test.ts`
- `tests/clarifying-contract.test.ts`
- `dist/request-intake-protocol-delivery/`

## 根拠と境界

User explicitly requested implementation of docs/superpowers/plans/2026-10-05-request-intake-conversation.md. Read that plan, its linked approved design and requirements/03-request-contract.md sections 6.1–6.4. Formal Tickets are execution/progress authority. Preserve all inherited dirty source; capture incremental before/after evidence, never reset or overwrite ordinary checkout. No actual chat send/replay, external AI/network fetch, dev DB reset, schema migration, commit/push, publication, notarization, app install/restart or credential disclosure. Local synthetic processes and guarded dedicated test DB only. Maintain Secret Scanner, readonly execution, authorization/session/generation and explicit human approval. Existing approved-plan R66/R67/R63 continuation is separate; never claim this preapproval flow creates Tasks.

Read relevant owned repository AGENTS and workflow skills; use TypeScript source, focused behavioral tests, scoped typecheck/lint and diff checks. Retain real checksum-verified source, incremental patch, local package inputs and validation under the mapped delivery path; Coordinator persists them before acceptance. Do not use floating Protocol dependency or directly import another Runtime repository's source. Missing external prerequisites are distinct from partial implementation/test errors.

## 対象と検証

Implement plan Task 1 in Protocol only. Read current Control Plane task-contract-schema.ts and clarifying-contract.ts plus their existing tests read-only. Move their pure DTO/validator authority into Protocol with identical exported names, errors, field/array/text/path restrictions and semantic acceptance; Control Plane reexports happen in R69. Keep focused modules task-contract-schema.ts and clarifying-contract.ts instead of placing both existing schemas inside one oversized intake file; this is placement only, not a contract change.

Define closed bounded RunnerRequestIntakeDecision discriminated CONTINUE/CLARIFYING/CONTRACT_DRAFT with existing question/Contract validation. Define server-authored RunnerRequestIntakeContext including current Request snapshot, ordered owner conversation, unresolved questions, current draft, allowed Repository identifiers and conversation sequence fence. Context belongs only to normal message/answer Commands; decision belongs only to successful normal message/answer Results. Preserve old text-only command/result shapes and accepted R66 result-only approved planning; no proposal/context smuggling through wrong operations/status/identity or unknown fields. Detached immutable parsed data, explicit schema version/bounds and original command binding must be testable. AI-supplied identifiers never grant authority. Document exact identity/version/sequence and replay rules for consumers; do not presume wire version constants prove compatibility.

Before implementation fix legacy schema acceptance/rejection fixtures and negative mixed decision/unknown/invalid scope tests. Test result-for-command identity, legacy/R66 compatibility and bounded structured context. Local compiler/test tools already exist; create offline local package containing union of R66 and R68 for checksum handoff, no manifest version change/published pin. Avoid removing retained R66 delivery artifacts during build/pack.

## 受け入れ条件

- [x] Shared parsers/exported DTOs preserve existing Question/Task Contract validation and public error behavior; no cross-Runtime source import.
- [x] Normal conversation context and successful decision have distinct strict schemas; legacy text-only and R66 outputs remain valid, wrong operation/identity/status/unknown input fails closed.
- [x] Focused compatibility/negative tests and Protocol typecheck pass; exact local package/source/checksums and consumer response/sequence handoff retained.

## READY gates

R66 DONE with retained package and known dirty Protocol source; same Group branch/base verified, no active Protocol owner. Consumer pure schema source may be read while R63 changes separate request files; no Control Plane writes. Fixed Workers idle after collection. User approved local plan implementation; no external connection needed.

## Coordinator attempt-01 review and correction

Completed report inspected and collected, but not accepted. Persisted all 21 checksum-listed actual source/package/API/evidence entries under acceptance-artifacts/AWOP-05-10-R68/attempt-01. Pure Question module is byte-identical to Control Plane; Contract differs only by its local Protocol import. Reported Protocol typecheck and 115 zero-skip tests pass. Coordinator checked actual generated parsers with synthetic inputs and found three consumer/closed-schema defects; Ticket remains IN_PROGRESS, not blocked.

1. A successful REQUEST_MESSAGE Result with CONTINUE and extraneous questionId is accepted and silently drops the extra field. Make normal result parsing operation-specific: message may not contain questionId, answer must contain its valid questionId, neither may contain command context. Add meaningful rejection tests rather than normalizing unknown fields away. Bind answer result questionId to the original command when validating result-for-command so AI cannot substitute a different question; preserve legacy valid matching answers.
2. Context rejects conversation entry sequence 0. Existing production request-api append starts at 0n, request-conversation-history emits zero-based history, and repository storage is zero-based. Align the new context with those existing sequences rather than forcing consumers to invent a +1 conversion. Keep strict increasing order/latest sequence fence and bounded nonnegative integers. Define empty-history representation explicitly, and test a real-shaped first saved message at sequence 0, further entries, stale/future/negative/duplicate order cases. Do not change Runtime source in this Protocol Ticket.
3. Context rejects allowedRepositoryIds: [] even without a draft. The approved plan asks the AI to clarify missing information; no repository is yet configured is legitimate CONTINUE/CLARIFYING input, and shouldn't prevent a conversation. Allow empty allowed list without granting authority. A draft still must use valid existing Task Contract nonempty Repository/scope rules and match authorized IDs; with an empty allowlist, every proposed draft must fail. Test this distinction and preserve bounds/duplicate/foreign rejection.

Correct within existing mapped Protocol source/tests, rerun invalidated focused tests/typecheck and relevant protocol compatibility checks (do not mechanically repeat unchanged whole suite). Preserve accepted R66 and attempt-01 package, regenerate a new checksum-reviewed local union package/API/handoff including all new files and a true incremental delta from this attempt snapshot. No fixed-pin publication/commit, consumer writes, extra flags or external calls. Retry same Ticket/profile; worker-1 idle after collection. R69 waits the corrected accepted contract/package.

## Coordinator attempt-02 acceptance

Report and correction delta inspected and collected. All 21 manifest entries verified and retained at acceptance-artifacts/AWOP-05-10-R68/attempt-02, including actual source, declarations and package. Local union archive SHA256: eb8aa7679fc6bfa20304fcb90369c0e40d809d0b0935d3fb28a3dbe9285243bf. Its five relevant public runtime modules match the tested compiled modules byte-for-byte; prior delivery directories are excluded.

Coordinator repeated the three synthetic parser probes: extraneous message questionId is rejected, first saved message sequence 0 is accepted, and empty Repository allowlist is accepted for conversation. Reviewed answer result-to-command binding and empty-allowlist draft rejection tests. Worker evidence: Protocol typecheck, focused tests 49/49 and full tests 117/117, zero skips, offline package/export verification and diff check pass. Pure schema preservation and bounded detached parser/source ownership reviewed. All three AC met for shared contract; no consumer/deployed compatibility or actual Task creation claimed. Keep actual package until all dependent consumers accepted; R69 may consume this checksum-pinned local artifact in isolated validation without published fixed-pin change.
