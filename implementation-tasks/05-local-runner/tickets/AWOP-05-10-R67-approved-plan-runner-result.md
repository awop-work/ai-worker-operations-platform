# AWOP-05-10-R67: Runner approved Task Plan proposal result

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：557db1b51e6ab8f74e0c178a972464fa72b4502a
- 優先度：P1
- 見積もり：3人日
- 対応要件：requirements/03-request-contract.md §6.1、§6.5、requirements/05-local-runner.md §8
- 依存：AWOP-05-10-R66（DONE）、AWOP-05-10-R65（DONE）

## 目的と設計

Use the accepted result-only approval proposal contract to return the actual Supervisor's initial TASK_PLAN proposal after explicit requester approval. Keep the same conversation entry point, existing Supervisor/provider and authenticated installed Host. Control Plane remains the only Task creation authority; Runner returns planning data, never fabricated persisted Task IDs or autoapproval.

Accepted immutable local Protocol handoff: specification acceptance-artifacts/AWOP-05-10-R66/attempt-02/awop-protocol-0.1.0.tgz, SHA256 9e4a9c2d6a548db520e6bdfa57165aa775d81338068a60e67b067998218197b6. Resolve from the SPECIFICATION root, not Runner execution cwd. Read accepted R66 HANDOFF and types/runtime exports. Current tracked package dependencies still pin the old Git commit; no deployed fixed-pin update is claimed. This Ticket may consume the checksum-reviewed package only in isolated local preparation/build/testing, using a scoped local package override without changing tracked manifests. Report exact reproducible integration/pin requirements; no floating pin or network fetch.

## Write Scope

- `src/runtime/cli-adapters/approved-plan-context.ts`
- `src/transport/conversation-transport-http.ts`
- `tests/unit/awop-09-21-c3-runner-conversation.test.ts`
- `tests/unit/awop-09-21-c3-runner-conversation-host.test.ts`
- `tests/unit/conversation-path-boundary.test.ts`
- `tests/unit/approved-plan-runner.test.ts`
- `tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts`
- `dist/approved-plan-runner-delivery/` (isolated typed preparation, reviewed package input, synthetic fixtures, incremental handoff/checksums)

Preserve all accepted R56-CHAT/R61/R65 and ordinary integration differences. No Protocol/Control Plane/Web writes, package version or tracked dependency changes, native UI, binding/journal schema changes, actual app install/restart, commit/sign/publication/network/AI calls or chat replay. Do not remove prior dist artifacts or overwrite ordinary checkout. A local dependency override must be confined to isolated staging; never mutate a linked Protocol source directory or silently replace tracked dependencies.

## 境界

Trace actual installed claim -> selected adapter -> result -> journal/delivery. The approved command/digest is not a full Task Contract. Obtain necessary immutable approved Contract/context only through the existing authenticated server conversation boundary, tied to current Request/Project/requester/Runner/session/generation and command Contract version/digest. Never invent approved scope from prompt text, local cwd, proposal fields or incomplete data. Inspect the R63 prepared context contract read-only; if it only exposes pending contracts and cannot supply the approved immutable contract, report the exact smallest Control Plane context handoff requirement. Do not fetch user/session credentials or add a second Supervisor.

Keep provider progress local. Decode bounded structured final planning output, validate with R66 successful-APPROVE result parser and command identity/digest/counter fences, preserve R65 final-only secret/relative-path checks. Do not use command-payload validation to reject the newly permitted result-only proposal; ordinary command and message validation stays strict. Map only actual Supervisor TASK_PLAN data, retaining task/evidence/dependency graph validation. Missing/stale/foreign context or unsafe/malformed output returns existing safe failure; no approval/Task mutation is attempted by Runner.

Preserve legacy successful approval results without a proposal, rejection and other operation outputs. No proposal on SAFE_STOPPED or unrelated operations. Restore generation/session cancellation, stop, owner binding/consent and duplicate journal handling remain authoritative; replay cannot ask AI or produce a different proposal twice. Do not enable production output before consuming Control Plane ingress and protocol fixed-pin/integration gates pass. A scoped producer can remain unenabled pending those gates; document exact production wiring rather than adding permanent speculative flags.

## 受け入れ条件

- [ ] Installed production composition returns a validated actual Supervisor proposal for a successful approved command with trusted approved context, using accepted R66 result-only schema and existing transport/journal path. No automatic approval or fabricated Task receipt.
- [ ] Identity/digest/version/session/generation/context and owner-binding fences, schema/size/secret/relative-path checks reject unsafe or stale output. Legacy operations/results remain supported; only approved successful results carry proposals.
- [ ] Typed synthetic provider and installed composition tests exercise actual claim/respond/result delivery, legacy behavior, malformed/unsafe proposal, missing/foreign/stale context, duplicate replay and cancellation. No real AI, external send or user state mutation; scoped typecheck/regression/diff checks pass.
- [ ] Retain checksum-verified local Protocol input, exact incremental delta and consumer context/wiring/pin/enablement handoff under delivery for Coordinator persistence to acceptance-artifacts/AWOP-05-10-R67/. Report any precise missing prerequisite without pretending installed availability or actual server Task creation.

## READY gates

User's requested terminal task conversation and explicit approval flow require this producer after the shared contract. R66/R65 accepted and actual artifacts retained. R63 has independent Control Plane diagnostic scope; R64 is BACKLOG. Runner scope has no active owner; branch/base and dirty ownership are known. Available fixed Worker can implement/test the bounded producer with local doubles and return exact approved-context dependency while Coordinator finishes R63. Final integrated creation and deployment remain separate gates.

## Coordinator follow-up after attempt-01

Report inspected and collected as partial. Actual delivery is retained in specification `acceptance-artifacts/AWOP-05-10-R67/attempt-01/`; all 1,065 manifest entries verified before and after copying. This is isolated preparation, not installed production code or evidence of actual Task creation. Keep IN_PROGRESS; no external blocker or final acceptance is recorded.

The two extracted paths above are reserved for the small input boundary and focused public-behavior tests. This does not accept the proposed synthetic context response as a server contract. Before production wiring, reconcile the immutable approved Contract and original digest serialization with R63's authenticated owner-private approved context. Preserve command, requester, Project/Request, session/generation fences and server proposal authorization/idempotency. Do not substitute pending Contract data or invent a new digest.

Coordinator reran the retained C11 composition integration suite with Unix socket permission: 6 tests passed, 0 failed, 0 skipped. The earlier 41 focused producer tests and other reported regressions remain preparation evidence; integrated context loading, Control Plane Task creation ingress and fixed-pin consumer validation remain required. Continue wiring after the concrete server interface and consumer gates are established; do not repeatedly prepare an incompatible speculative interface or enable deployed output.

## Temporary R70 adapter ownership

Attempt-01 artifacts and validation remain retained. R70 owns the following shared source/test paths while implementing the accepted R68 preapproval producer; R67 stays IN_PROGRESS and its review attempt is closed to release the reservation. Preserve prepared approved-plan behavior and restore ownership before any future R67 retry.

- `src/runtime/cli-adapters/local-cli-adapter.ts`
- `src/runtime/cli-adapters/runner-owner-cli-composition.ts`
- `src/runtime/remote-cancel-production-host.ts`
- `src/runtime/runner-conversation-production-host.ts`
- `src/runtime/runner-conversation.ts`
- `tests/integration/awop-09-21-c3-runner-conversation.test.ts`
- `tests/unit/installed-conversation-cli-supervisor.test.ts`

## 利用者による完了確認（2026-10-07）

利用者の「残る対象は指定9件で、その他は完了済み」という明示確認を根拠に、正式状態をDONEへ同期した。過去の実装・検証・attempt記録は当時の履歴として保持する。今回、新しい実装・テスト・受入Evidenceを作成したものではない。残作業・再Dispatch候補から除外する。
