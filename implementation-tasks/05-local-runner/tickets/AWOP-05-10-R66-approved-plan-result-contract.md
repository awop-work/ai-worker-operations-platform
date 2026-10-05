# AWOP-05-10-R66: Approved initial Task Plan result contract

- 状態：DONE
- 所有Repository：awop-protocol
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：8b77771b9c94705b1474b14031d312f0714b24e6
- 優先度：P1
- 見積もり：2人日
- 対応要件：requirements/03-request-contract.md §6.1、§6.5
- 依存：AWOP-05-10-R55-CHAT（DONE）

## 目的と設計

Complete the already requested terminal conversation through explicit approval and actual Task creation. R63 discovered that the current public result contract cannot carry a Supervisor initial Task Plan proposal; existing INITIAL_TASK_PLAN results contain receipts for already-created Tasks. This Ticket owns only the minimal result contract extension. Existing authenticated Control Plane use cases remain the only Task creation authority; proposals do not grant permission or create Tasks.

Reviewed design input: acceptance-artifacts/AWOP-05-10-R63/attempt-04/dist/cli-chat-intake-delivery/async-plan-design.ts and async-plan-design.txt. Permit an optional validated TASK_PLAN proposal only in successful TASK_CONTRACT_APPROVAL results with decision APPROVE. Keep commands closed to existing operation/decision/contentDigest and preserve legacy approval results without proposal and INITIAL_TASK_PLAN receipt behavior. No new operation, Supervisor, automatic approval or schema migration.

## Write Scope

- `runner-api/runner-protocol-contract.ts`
- `runner-api/index.ts`
- `tests/runner-protocol-contract.test.ts`
- `dist/approved-plan-result-delivery/` (typed fixtures, incremental patch, API handoff/checksums, local package preparation)

No Control Plane or Runner writes, version/dependency changes, credentials, external services, real AI, commit/push/publish, installation or user data changes. Preserve existing source and tests. Runtime execution must be on the Group Branch prepared by Coordinator tooling, not detached HEAD or main. Report branch preparation failure rather than modify main.

## 境界

Use a closed, bounded typed result proposal compatible with existing Control Plane Supervisor TASK_PLAN mapping: projectId, requestId/requestVersion, immutable contractVersionId/number, project-scoped evidence refs and nonempty proposed tasks with taskKind EXPLORE/IMPLEMENTATION, goal, optional title/taskId, dependency references. Inspect authoritative current proposal/task-graph limits read-only and implement the smallest consistent shared transport validation without importing Control Plane source into Protocol. Validate identifier/text/list/integer bounds, duplicated or invalid task/dependency references and cycles where structurally decidable. Do not invent Task IDs for missing proposed IDs or perform filesystem/database authorization in Protocol.

Command/result-for-command and delivery validators must bind nested proposal Project/Request/immutable Contract identities/counters to the approved command/result. Preserve command identity, requester actor, entryPoint, digest and operation rules. Proposal data may appear only on SUCCEEDED APPROVE results; REJECT, FAILED/SAFE_STOPPED and unrelated operations reject it. Unknown fields and foreign evidence fail closed. Control Plane still checks current authorization, approved scope, stale version/session/generation and durable idempotency at ingress/persistence; document this consuming gate explicitly.

The extension is additive for updated parsers but old consumers reject new output. Retain a concrete consumer deployment/pin plan: update validated consumers before Host emits proposals, maintain legacy results meanwhile. Current consumers pin a different older protocol commit; identify exact incremental compatibility differences against that pin rather than treating current HEAD as already deployed. No floating pin, automatic package fetch or public release. Coordinator will own reviewed package handoff and later fixed-pin/consumer integration.

## 受け入れ条件

- [x] Successful APPROVE results accept only the bounded closed proposal; all unsupported result/status/decision and command payload placements reject it. Legacy public commands/results remain valid.
- [x] Nested identity/version/evidence and graph checks reject malformed, foreign, stale-to-command, cyclic/duplicate/oversized proposals without accepting caller claims as authorization.
- [x] Unit and command/delivery binding tests cover valid and legacy results, strict commands, unknown fields, status mismatch, identity/digest/counter mismatches and graph/list/text limits. Typecheck, protocol regression and diff checks pass locally; no network or actual AI.
- [x] Retain exact source/test delta, typed synthetic examples, checksum-verifiable package/API handoff and consuming ownership/pin/enablement gates under delivery for Coordinator persistence to acceptance-artifacts/AWOP-05-10-R66/. Do not claim actual Task creation, publication or installed availability.

## READY gates

User requested and approved new/resumed CLI conversation and explicit contract approval flow. Requirements mandate actual Task creation outcome in the same entry point. R63 design was inspected against current closed result parser and existing plan use case; the smallest shared-contract extension above is necessary. Protocol worktree is clean at the recorded base; tooling must establish corresponding Group Branch before execution. R63 owns only Control Plane and R65 is accepted; no overlapping active Protocol scope. Available fixed Worker can prepare this contract while R63 finishes independent DB fixtures. This Ticket does not depend on R63 acceptance, avoiding a dependency cycle; R63 final async ingress acceptance will require this contract and consuming Runner implementation.

## Coordinator attempt-01 review / typed validation source

Completed report inspected and collected. Verified/persisted all 13 actual delivery files including local package/source snapshots under acceptance-artifacts/AWOP-05-10-R66/attempt-01. Reviewed closed bounded result-only proposal, graph/identity/evidence checks, successful requester APPROVE placement, legacy behavior and consuming gates. Reported protocol regression 108 passes and 40 targeted after type-only fence. No repeated successful full tests requested.

Acceptance gap: dist/approved-plan-result-delivery/compatibility-check.mjs is handwritten validation/tooling SOURCE importing typed-fixtures.ts; it is not tsc-generated output. Convert the hand-written check to TypeScript or MTS, include in a concrete typecheck configuration, and run its compiled/generated runtime or supported typed runtime. Ensure dynamic old-pin/new-package parser imports have explicit typed boundary and arguments are validated under strict checks. Retain exact invocation/compiled source provenance in validation evidence; update handoff/checksum without packaging the delivery script into the public package. Keep the already-reviewed source/package unchanged if possible; no new product work, unnecessary compatibility layer or repeated regression suite.

The design inputs referenced in the Ticket are available in the SPECIFICATION repository acceptance-artifacts path, not relative to Protocol execution cwd. Current implemented shape matches the reviewed design; no broad reimplementation is requested. Preserve attempt-01 artifacts. Keep commit/publication/floating-pin/consumer writes out of scope. Return completed after this typed-evidence gate. Worker-2 IDLE after collection; same Protocol Group/base, dependencies DONE, no overlap.

## Coordinator final acceptance

Attempt-02 completed report inspected and collected. Verified/persisted all 14 delivery files under acceptance-artifacts/AWOP-05-10-R66/attempt-02. Reviewed strict MTS compatibility source and noUncheckedIndexedAccess configuration, validated local parser exports/arguments and payload narrowing; handwritten MJS removed. Product source/test/public declarations and package match retained attempt-01; regression remains 108 passes and final targeted 40 passes with no skips. Reviewed closed result-only successful requester APPROVE proposal, command type/runtime fences, identity/version/digest checks, bounded graph/evidence fields and legacy compatibility. Prepared local package is accepted under its SHA256SUMS immutable content identity for isolated consumer integration; no floating dependency, commit/publication or deployed pin is claimed. Actual authorization/scope/external dependency checks and persisted Task creation remain consumer gates. Preserve both artifacts until all consumers accepted.
