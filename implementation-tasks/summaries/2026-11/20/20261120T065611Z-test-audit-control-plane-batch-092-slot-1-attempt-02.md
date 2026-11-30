# test-audit-control-plane-batch-092 実行Summary

- Task: test-audit-control-plane-batch-092
- Worker: slot-1
- Attempt: 3304457f-25a9-48f3-93b7-4420f4d6a324
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T06:56:11.718Z

## 実行結果

Read-only static audit of tests/unit/awop-04-13-initial-plan-admission.test.ts: 25 test declaration sites register 35 runtime cases, assuming module initialization completes. Primary case counts: A=28, B=0, C=0, D=0, E=0, F=0, U=7. A denotes an important detected boundary for which no equivalent was established in this inspection, not proof of global uniqueness. No tests were run. Coordinator baseline 926772ffe2e8b13644de942190671860012db6c7 was supplied; the current HEAD was not independently verified.

## 変更Path

- なし

## 検証

- Static inspection only; no commands or tests executed: Inspected target declarations, fixture and producer boundary, relevant requirements, TypeScript test inclusion, compiled-test discovery and CI entry. CI success, actual runtime registration and current HEAD remain unverified.

## Findings

- 報告（未検証）: Execution is separate from test value: .github/workflows/ci.yml:3-5,33-39 invokes npm run check on PR and manual dispatch; package.json:51-55 builds tests and runs test:run:regular; tsconfig.control-plane-tests.json:69 includes this file; scripts/quality/run-compiled-tests.ts:44-60,98-125 discovers compiled tests and invokes node --test; scripts/quality/database-gate-test-paths.ts:11-13,126-151 excludes only registered integration paths, not this unit file. No skip or conditional registration appears in the target. These are static execution conditions, not evidence that CI actually ran or passed; a valuable test can still be skipped or fail before execution.
- 報告（未検証）: Requirements context: requirements/04-workflow.md:98-105 identifies Requester Runner, authenticated Request/Task relationship and Planned Impact; requirements/07-conflict-and-gates.md:98-122 requires conflict evaluation before Queue and Project isolation. Producer validations are visible at src/control-server/persistence/task-plan-workflow-admission.ts:48-68,123-165. No prior audit classifications were used.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:55 — U — passes owning transaction, Contract and proposal order: asserts identical input object, explicit order and reverse plan read order. Valuable handoff, but importance and equivalent caller coverage are not established.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:64 — U — producer failure propagates identical error; supports rollback by caller but never exercises an actual transaction or rollback. Distinct detection value versus other tests remains unconfirmed.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:70 — U — replay flag reaches producer exactly once; no queue or Impact effects are inspected despite test title. Equivalence and necessity of this isolated forwarding assertion are uncertain.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:90 — A — generated `rejects project mismatch before producer mutation`: wrong ProjectContext yields invariant violation and zero producer calls.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:90 — A — generated `rejects request mismatch before producer mutation`: wrong Plan request yields invariant violation and zero producer calls.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:90 — A — generated `rejects contract mismatch before producer mutation`: old approved Contract version yields invariant violation and zero producer calls.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:90 — A — generated `rejects task mismatch before producer mutation`: foreign Task Plan IDs yield invariant violation and zero producer calls.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:90 — A — generated `rejects order mismatch before producer mutation`: foreign Task ID in proposal order yields invariant violation and zero producer calls.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:90 — A — generated `rejects duplicate mismatch before producer mutation`: duplicate ordered Task ID yields invariant violation and zero producer calls. Expansion parameters are project, request, contract, task, order, duplicate from lines 80-89.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:98 — A — PLANNING plan does not invoke admission producer; protects queue-admission state boundary.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:107 — U — malformed injected producer is rejected at repository construction with store-unavailable code; practical exposure and equivalent coverage need investigation.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:113 — A — fabricated ProjectContext is rejected without running producer; asserts sanitized error and absence of cause.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:122 — U — queue admission error retains identity, reason code and retry time through rethrowWrite; observable error propagation is tested directly, but end-to-end boundary equivalence and whether this is unique are unresolved.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:162 — A — parses and preserves semantic Impact, rejects extra untrusted taskId, accepts legacy proposal lacking Impact; compatibility and closed input are combined in one runtime test.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:173 — A — rejects cross-project evidence, invalid access mode and accessor property without invoking its getter; three checks in one test.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:184 — A — missing source and mismatched requester are rejected at producer scope boundary; this does not independently assert database access counts.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:265 — A — one runtime test loops over seven source cases: requester, project, request, contract, contract version, plan, task count. Each expects scope violation, no transaction property read and no recorded effects; these are not seven separately registered tests.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:293 — A — mock-transaction production composition creates Impact, evidence, NO_CONFLICT decision and first Queue entry, then replay preserves Impact count, Queue count and sequence; does not prove real DB atomicity.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:310 — A — stale Map, superseded Evidence and missing admission policy fail closed; checks no Impact for first two and no Queue for last. Generic rejection checks can pass on unrelated failures.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:324 — A — capacity limit rejects without Queue entry and changed replay returns version conflict without adding Impact or Queue; two input boundaries in one case.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:340 — U — accepted Supervisor source reaches the transaction through the repository's legacy-shaped input. The test accepts any rejection and proves only that the mocked transaction was reached, not that admission or persistence succeeds.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:354 — A — departed membership and newer restore generation reject before Impact, incomplete Baseline rejects, and disabled stored role permission still permits this default-role path; these four assertions are one runtime case. It does not assert permission revocation rejection despite the test title.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:373 — A — unknown semantic state rejects with version conflict, without decision or Queue, preventing fabricated NO_CONFLICT.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:386 — A — sibling writes conflict before Queue and decision, while two mock Impact writes have occurred; also checks restricted diagnostic vocabulary and no Project ID leakage. Mock writes are not rolled back here.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:415 — A — confirmed Code Graph association admits Impact and Queue and replay does not add Queue entry.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:426 — A — generated `Code Graph evidence rejects relation mismatch without Impact or Queue mutation`: absent association rejects and leaves both arrays empty.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:426 — A — generated `Code Graph evidence rejects version mismatch without Impact or Queue mutation`: changed graph version rejects before recorded Impact/Queue.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:426 — A — generated `Code Graph evidence rejects repository mismatch without Impact or Queue mutation`: wrong graph repository rejects before recorded Impact/Queue.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:426 — A — generated `Code Graph evidence rejects commit mismatch without Impact or Queue mutation`: old base commit rejects before recorded Impact/Queue.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:426 — A — generated `Code Graph evidence rejects generation mismatch without Impact or Queue mutation`: wrong graph generation rejects before recorded Impact/Queue.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:426 — A — generated `Code Graph evidence rejects status mismatch without Impact or Queue mutation`: superseded graph rejects before recorded Impact/Queue. Expansion parameters are relation, version, repository, commit, generation, status from lines 425-433; rejections are not code-specific.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:440 — A — Repository-owned semantic node is rejected before recorded Impact and Queue; generic rejection does not identify exact cause.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:448 — A — changed confirmed Evidence content cannot reuse accepted Impact on replay; expects version conflict and unchanged Queue count.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:457 — A — saved initial decision hash equals conflict snapshot read after enqueue; detects incorrect final Queue snapshot association.
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:471 — U — persists mock sibling impacts then constructs synthetic disjoint semantic inputs: missing FILE impacts produce physical and semantic NEEDS_REVIEW; added canonical FILE impacts produce NO_CONFLICT. Important conflict behavior, but the mutated synthetic boundary and potential coverage by dedicated conflict tests need comparison before assigning A or B.
- 報告（未検証）: No B or E designation is made without an inspected alternate proving the same input, observed result and fault; no F designation is made without compatibility and dynamic-reference evidence. A=28 and U=7 are runtime-case counts; declaration-site counts are A=18 and U=7.

## Follow-up

- For the seven U cases, compare same-boundary alternatives and caller-level effects before proposing deletion or consolidation.
- Verify the current HEAD against the coordinator baseline if exact snapshot identity is required; no executable Git tool was available in this read-only session.
