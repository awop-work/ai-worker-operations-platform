# test-audit-control-plane-batch-176 実行Summary

- Task: test-audit-control-plane-batch-176
- Worker: slot-2
- Attempt: c291ff9d-9509-4387-b8c5-647d1ec5842c
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:32:49.662Z

## 実行結果

Static, read-only audit: 15 test declaration sites register 20 runtime cases: conversation history 11 sites/16 cases, impact analysis 4 sites/4 cases. Primary counts: A=18, U=2, B=C=D=E=F=0. A identifies an important contract or regression boundary for which this inspection did not establish a matching stable alternative; it is not proof of repository-wide uniqueness. Runtime execution, CI results, and the exact checkout HEAD were not independently verified. The supplied starting status reports 926772f, consistent with the stated baseline prefix; no later-change evidence was observed.

## 変更Path

- なし

## 検証

- Static inspection only; no commands or tests executed: Read target declarations, production paths, relevant requirement, test build/discovery configuration and CI workflow; CI execution and current full HEAD remain unverified.

## Findings

- 報告（未検証）: Execution and value are independent: A or U cases can still fail to run in a particular CI attempt. Static entry evidence: .github/workflows/ci.yml:3-5,17-39 runs npm run check on pull_request and workflow_dispatch; package.json:51-53 builds tests then runs test:run:regular; tsconfig.control-plane-tests.json:145-151 explicitly includes both files; scripts/quality/run-compiled-tests.ts:44-60,80-85,98-122 discovers compiled .test.js files and invokes node --test; scripts/quality/database-gate-test-paths.ts:11-13,126-153 excludes only registered integration paths, not these unit tests. No skip or conditional registration appears in either target file. This establishes intended CI inclusion, not a successful run.
- 報告（未検証）: History tests/unit/request-conversation-history.test.ts:38 — A — structured successful reply projects text only once, sequential numbering, different author, frozen records, deterministic repeat, and no input sequence mutation. Tests duplicate projection rather than actual storage or transactional idempotency; source projection at src/control-server/request/request-conversation-history.ts:75-109.
- 報告（未検証）: History :51 — A — legacy successful text remains visible and is an ANSWER, protecting compatibility; the title's claim of no invented contract/question creation is not separately asserted. No obsolete-contract conclusion is warranted.
- 報告（未検証）: History :58 — A — RUNNER_UNAVAILABLE SAFE_STOPPED notice is visible and a DUPLICATE reply is omitted; two observable outcomes in one case.
- 報告（未検証）: History :67 — A — hidden request returns null and the reply store is not read, protecting request privacy; requirements/03-request-contract.md:128-134 and source :66-74.
- 報告（未検証）: History :73 — A, three registered cases from :72: foreign history projectId, requestId, actor fails closed. Each injects the named foreign identity and asserts scope mismatch; src/control-server/request/request-conversation-history.ts:81-85. These are three node:test cases, not three declarations.
- 報告（未検証）: History :78 — U — malformed CONTRACT_DRAFT decision throws in the imported public protocol parser before projection. This protects a protocol input boundary, but neither the owning protocol test suite nor matching alternative was inspected, so uniqueness and deletion safety are unresolved.
- 報告（未検証）: History :82 — A — same-timestamp persisted messages passed in reverse order are ordered by sequence before the reply; src/control-server/request/request-conversation-history.ts:100-109.
- 報告（未検証）: History :88 — A — UNANSWERED_QUESTIONS notice replaces the AI question in history and the same text is supplied to subsequent intake context. It does not exercise actual persistence.
- 報告（未検証）: History :103 — A, four registered cases from :99-102: INVALID_FIELD/goal/目的; SCOPE_CONFLICT/scope/競合; INVALID_REFERENCE/evidenceRefs/参照; INVALID_FORMAT/repositoryAssessments/形式. Each requires the bounded field/reason text, says no specification was saved, and excludes misleading safety, approval and raw decision wording. requirements/03-request-contract.md:78 and src/control-server/request/request-conversation-history.ts:9-24 support the user-facing boundary.
- 報告（未検証）: History :115 — A — generic PAYLOAD_INVALID retains a generic safety notice, while SPECIFICATION_INVALID replaces a false saved/approval success claim. Two distinct assertions share one registered case.
- 報告（未検証）: History :126 — U — public protocol parser rejects both an unbounded rawAIOutput field and validation diagnostics on RUNNER_UNAVAILABLE. The protocol is externally owned and alternate coverage was not established; this unit does not test history projection itself.
- 報告（未検証）: Impact tests/unit/request-impact-analysis.test.ts:54 — A — dispatch, repeat polling, result acceptance and completed no-repository limitation with unchanged context. Important limitation: :32 counts distinct serialized commands using a Set, not actual send invocations; a duplicate identical send would not fail this assertion, and the mock does not prove durable storage or real transaction atomicity.
- 報告（未検証）: Impact :65 — A — one registered case loops over foreign requester, mismatched idempotency key and restore generation, then changed conversation; each polling result fails closed, and changed context also rejects result acceptance with no mock application completion. Loop iterations are assertions inside one test, not separately registered cases. requirements/03-request-contract.md:82,88 and src/control-server/request/request-impact-analysis.ts:48-61,102-113 establish relevance.
- 報告（未検証）: Impact :78 — A — one registered case exercises four combinations: runner replacement or session replacement, each before first target read or immediately after it. All must reject stale result and leave mock applications at zero; src/control-server/request/request-impact-analysis.ts:103-109,152-161. The callback timing simulates a race, but mocks do not prove database locking.
- 報告（未検証）: Impact :95 — A — a newer command makes result acceptance reject before the fake APPLIED completion; src/control-server/request/request-impact-analysis.ts:122-134. The mock is not evidence of a real transaction or FK lock; integration coverage such as tests/integration/request-intake-conversation.test.ts:1305 addresses a real lock boundary, so it is not claimed to be an exact duplicate.
- 報告（未検証）: No B or E assigned without a demonstrated matching alternate input boundary, observed result and fault. No D assigned: these tests have meaningful assertions and static CI registration; insufficient evidence exists to call execution conditions impossible. No C or F assigned: local implementation assertions coexist with meaningful observable outcomes, and legacy compatibility is explicitly exercised. tests/integration/request-intake-conversation.test.ts:1278-1302 covers reconnect, delivery and persisted receipt but differs from the impact unit cases' mocked boundaries and scenarios.

## Follow-up

- なし
