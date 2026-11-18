# decision-review-empty-request-composition-contract 実行Summary

- Task: decision-review-empty-request-composition-contract
- Worker: slot-1
- Attempt: b8e2bbb0-b7ee-4fcd-8a92-c06feec59c3f
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-10-26T12:10:28.360Z

## 実行結果

UNKNOWN: authoritative evidence requires authenticated, durable Request conversation delivery, but does not specify whether an empty collection POST must initiate synthetic AI processing. Neither changing the Route nor declaring the retained assertion obsolete is justified yet.

## 変更Path

- なし

## 検証

- shasum -a 256 <supplied routeSnapshot>: Matched 58885b0f65f75ead304d12382d5d27b7cdf195acb86eb8ceb83f73b8661eb450.
- Read supplied Route/test snapshots and scoped requirements, ADRs, and formal Tickets: Static comparison completed. No tests, scripts, builds, network connections, live Runtime reads, or mutations.
- git show / git diff HEAD --stat for cited Spec evidence: Spec HEAD identified as b16a440fb9f5da6e1da951ed913f1977477b2557 (2026-10-16); no HEAD differences in checked primary requirements, ADRs, and C0/C2/C3/C4/C4-D0/C14 Tickets. Also inspected requirements/03-request-contract.md §6.1 at Ticket-cited commit 9181b82.

## Findings

- 報告（未検証）: OBSERVED — The fixed collection Route authenticates, checks CSRF and REQUEST_CREATE authorization, derives a Request identity from Project/requester/idempotency key, invokes requestApi.create, handles an existing Request, and returns 201 (empty-request-contract.route-snapshot.ts:688–800). It contains no invocation of startRequest or conversationSender. The test posts an envelope containing {}, confirms 201 and REQUEST_INTAKE, then requires requestCommands.length === 1 and operation REQUEST_MESSAGE (empty-request-contract.test-snapshot.ts:558–585). Its create stub only returns a Request record; appendConversationMessage throws (338–357). This establishes an implementation/assertion mismatch, not which behavior is authoritative.
- 報告（未検証）: AUTHORITATIVE — requirements/03-request-contract.md §6.1 at both 9181b82 and current Spec HEAD requires Web/CLI conversations to reach requester approval through the initiating interface, with Supervisor on the requester's Runner. Current §6.1 additionally protects saved messages, explicit retry, operation reuse, and read-only GET (lines 70–82). requirements/12-acceptance-scenarios.md AC-01/02/19 requires conversation completion and requester-owned execution, including offline waiting (lines 7–19, 253–259). None defines an empty HTTP creation payload as a first user message or specifies a synthetic dispatch trigger.
- 報告（未検証）: AUTHORITATIVE BOUNDARIES — AWOP-09-21-C2 §対象/受け入れ条件 requires conversation delivery and a production C2 composition without silent fallback (lines 25–40); C14 requires durable production delivery/results and rejection of stale or unauthorized operations (lines 34–52). C4-D0 requires use of creation/conversation/approval APIs (lines 39–43), while C3 requires CLI-origin conversation completion and duplicate prevention (lines 23–37). These distinguish responsibilities but do not equate Web container creation, explicit first-message submission, CLI startRequest, and UI orchestration. Accepted ADR 0008 §§決定/Runtime上維持する決定 assigns API, UI, and shared-contract ownership; it supplies no empty-create dispatch rule. ADR 0002 is explicitly a design candidate (line 3), so its schema discussion cannot resolve the policy.
- 報告（未検証）: UNRESOLVED — The precise ambiguity is whether product-level 'Request creation' means allocating REQUEST_INTAKE alone, submitting an actual first requester message, or an orchestration combining both. The supplied snapshots expose the collection POST but contain no frozen public conversation handler, Web submission caller, or CLI startRequest implementation proving the latter flows. Relevant narrow supplemental snapshots would be Control Plane's requests/[requestId]/conversation/ Route and request-plan-control.ts, Web's src/app/request-center/request-center-api.ts plus its submit orchestration, and the CLI startRequest caller. Implementation evidence could establish reachability, but would still need authoritative policy to justify a correction.
- 報告（未検証）: PROPOSAL / PROTECTED BEHAVIOR — Obtain one explicit authoritative decision on the empty-create trigger before editing either expectation or behavior. If container-only creation is confirmed, preserve zero dispatch there and retain positive production-composition coverage through an explicit first-message public operation. Preserve current Membership/requester/Project checks, requester-owned Runner targeting, durable conversation and operation identity, duplicate suppression, and requester approval before Task creation (requirements/02-project-access.md:83–89; requirements/03-request-contract.md §§6.1, 6.3, 6.5; requirements/09-interface-and-artifacts.md §15.1). Coordinator-supplied original/current Route byte equality means this is not evidence of a State52 Route regression. The supplied successful-201 then 0 !== 1 failure is distinct from the earlier pre-test Jiti constructor/source mismatch; that loader failure establishes no baseline for this assertion. State-task acceptance and retry/dispatch gates remain unchanged.

## Follow-up

- Clarify in the authoritative Request/API contract whether empty collection creation initiates AI processing or waits for an explicit requester message, including first-message persistence and idempotency semantics. Until then, retain UNKNOWN and make no behavior or test change.
