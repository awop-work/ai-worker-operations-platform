# decision-review-cp-analysis-native-contract 実行Summary

- Task: decision-review-cp-analysis-native-contract
- Worker: slot-1
- Attempt: c0fe006c-a24d-42f8-94c5-3feff765cb90
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-26T06:49:21.697Z

## 実行結果

Completed the bounded static contract review. Read all thirteen complete builders, relevant public tests, primary Map requirements and formal Tickets. No missing existing identity-consumer write path was found beyond the proposed forty paths. Migration acceptance remains unverified.

## 変更Path

- なし

## 検証

- Read-only git status/diff and rg/cat/sed inspection: Inspected current dirty changes without modifying them; checked instructions, applicable decision/readability/TypeScript/test skills, owners, exports, callers and tests.
- Application imports, builds, tests and service operations: Not performed, as required by this review contract.

## Findings

- 報告（未検証）: C1 — Existing consumer closure fits the forty paths. Module-path searches and caller inspection supplement the thirteen-name search: generic-analyzer.ts:41 and change-set-draft-ingress.ts:169 reexport their contract owners, so their guards must propagate through those existing exports. Named/type references and Node assert constructor arguments are covered, including tests/unit/awop-04-13-initial-impact-baseline.test.ts:62 and awop-08-05-supervisor-impact-draft.test.ts:97. No additional alias, namespace, dynamic or Jiti family-value consumer requiring edits was identified; inspected loaders consume other modules or composition bridges. Preserve independent classification: src/app/api/projects/[projectId]/baseline-drafts/route-shared.ts:601 reads arbitrary error codes; map-node-rename-merge-split.ts:393 intentionally checks native Error plus code. Neither becomes an issued-family guard. Keep native/external classes and other Error families outside these thirteen. BaselineDraftLifecycle and ChangeSetDraftIngress state-owner emulation remains separate. Remove all thirteen Error constructor/prototype/State/builder-forwarder mechanisms; the existing helper needs no change.
- 報告（未検証）: C2 — Preserve native allocation and metadata assignment semantics. All thirteen builders allocate new Error before assigning metadata. BaselineDraftLifecycleError, GenericAnalyzerError and TaskImpactWorkflowError own code then name, without field; the other ten own code, field, name in that order, including field: undefined when omitted. These assigned properties are enumerable, writable and configurable despite readonly types; errors remain mutable and have no added cause. BaselineMapDraftError always uses BASELINE_MAP_DRAFT_INVALID and its fixed message (baseline-map-draft.ts:50). The other twelve use direct ordinary-object ERROR_MESSAGES[code] lookup, with no code default or fallback: an absent/unknown lookup yielding undefined produces no own message; inherited keys such as __proto__ still undergo native message conversion. Preserve untyped code/field values and lookup-before-assignment order. Keep exact known messages, names, fresh identity and native message/stack behavior; stack frame text changes with allocation location. Constructibility and the custom prototype are intentional removals. src/shared/error-family.ts:2 supplies issuance identity independent of mutable metadata; copies, forged names/codes, wrappers and foreign-module issuance must fail its guard, while reexports share issuance. Preserve same-object rethrows and mapping precedence at baseline-draft-lifecycle.ts:181, generic-analyzer-git.ts:216 and change-set-draft-ingress-policy.ts:222.
- 報告（未検証）: C3 — Requirements are sufficient; concrete validation evidence is still absent. requirements/08-maps.md §§13.2, 13.4–13.12 and AWOP-08-03-C1, 08-04-C1, 08-05-C1, 08-06-C1, 08-07-C1 and 08-08-C0/C1 require the existing privacy, authorization, Version, Snapshot and Node boundaries; none requires retaining constructors. Use the thirteen proposed unit suites and tests/baseline-analysis-api/baseline-draft-lifecycle.test.ts. Also include unchanged tests/unit/awop-08-07-c1-incremental-consistency.test.ts and tests/integration/awop-08-05-supervisor-impact-draft.test.ts: these exercise in-memory/injected public behavior without named-family identity assertions and need validation coverage, not automatic write-scope expansion. Existing tests cover codes, redaction, scope and state outcomes but lack the thirteen-family native metadata/default/unknown-table and issuance/foreign-instance regressions. Add only those missing public checks and focused same-object/error-priority checks through existing repository/runGit seams. Compile the scoped DB roots tests/integration/awop-04-13-initial-impact-baseline.test.ts, awop-08-06-verified-impact-workflow.test.ts and awop-08-07-c1-baseline-apply.test.ts, plus the related existing baseline-persistence root; do not execute or count skips as DB evidence. The Generic Analyzer integration suite uses real local Git. C3 still needs the grouped strict before/after program, explicit root manifest, raw/rewritten emit provenance, native comparisons, non-family-body audit and targeted lint/diff results; no such outcome is claimed here.

## Follow-up

- なし
