# test-audit-normalize-web-001-010 実行Summary

- Task: test-audit-normalize-web-001-010
- Worker: slot-1
- Attempt: 3343970c-c73d-43cc-9a36-2b18c98c15f4
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-20T02:54:40.927Z

## 実行結果

Partial, read-only ledger for coordinator-accepted web batches 001–010 only: 18 distinct source files, 175 reported declaration sites and 204 potential registered test cases, with reported primary classifications A=181, C=3, U=20 and B=D=E=F=0. These are not actual execution counts or a whole-repository total. Counts are normalized from the reports, not independently recounted in full; relevant generated registrations and execution pathways were spot-checked. No tests, external connections, or file changes.

## 変更Path

- なし

## 検証

- Read-only inspection of the ten batch summaries and targeted web source/configuration searches: Completed; spot-checked generated registrations, an internal loop, wrapper import and configured execution pathways. No tests or external connections were run.

## Findings

- 報告（未検証）: Notation: report references below are relative to the spec repository; test and configuration references are relative to web. Each file entry gives declaration sites / potential registered cases / primary categories. Potential nodes assume registration loops run normally; they do not establish executed, passed, skipped, or discovered counts. U is retained rather than inferred into another category. Report classifications are observations from the original assessments, not a new full-case review.
- 報告（未検証）: 001 — implementation-tasks/summaries/2026-11/19/20261119T142920Z-test-audit-web-batch-001-slot-2-attempt-01.md:12,25-40. tests/api-client.test.ts:9: 9/9, A=8 U=1; tests/console-navigation/navigation.render.test.tsx:98: 7/7, A=7. Batch 16/16 A=15 U=1. U at api-client.test.ts:151 concerns whether the precise error-code format and length are contractual; the case also tests malformed-body resilience.
- 報告（未検証）: 002 — implementation-tasks/summaries/2026-11/19/20261119T143204Z-test-audit-web-batch-002-slot-2-attempt-01.md:12,24-28. tests/console-navigation/sidebar.interaction.test.tsx:79: 5/5 A=5. Batch 5/5. Its role and link iterations are within a registered case, not additional nodes; shim-based focus checks are not real-browser verification.
- 報告（未検証）: 003 — implementation-tasks/summaries/2026-11/19/20261119T143438Z-test-audit-web-batch-003-slot-3-attempt-01.md:12,25-45. tests/current-user/api.test.ts:17: 21/27 A=25 C=2. Source tests/current-user/api.test.ts:462-470 confirms one declaration inside a seven-element registration loop, adding six nodes; the other loops described in the report are within cases. C cases at :248 and :360 include meaningful mapping assertions as well as private access-order assertions; C is not a safe-deletion recommendation.
- 報告（未検証）: 004 — implementation-tasks/summaries/2026-11/19/20261119T143942Z-test-audit-web-batch-004-slot-1-attempt-01.md:12,27-60. tests/current-user/interaction.integration.test.ts:189: 34/55 A=53 U=2. Generated registration sites at :616, :750, :765, :873, :949, :1200, :1255 and :1284 account for the 21 extra potential cases; :609-616 and :764-765 directly show registration loops. U=2 are two of three generated cases at :873. Duplicate generated names do not make distinct registrations one node.
- 報告（未検証）: 005 — implementation-tasks/summaries/2026-11/19/20261119T144305Z-test-audit-web-batch-005-slot-3-attempt-01.md:12,25-36. tests/current-user/render.integration.test.ts:105: 8/8 A=6 U=2; tests/display-version.test.ts:5: 1/1 A=1; tests/help/navigation.test.ts:9: 2/2 A=2. Batch 11/11 A=9 U=2. The U cases are render.integration.test.ts:105,118; the redirect combinations in navigation.test.ts:9 are within one case.
- 報告（未検証）: 006 — implementation-tasks/summaries/2026-11/19/20261119T144627Z-test-audit-web-batch-006-slot-1-attempt-01.md:12,25-44. tests/human-gates/api.test.ts:80: 11/13 A=11 U=2; tests/human-gates/logic.test.ts:44: 6/6 A=6. Batch 17/19 A=17 U=2. Source tests/human-gates/api.test.ts:255-260 confirms a three-entry registration loop; :150 is instead a single case with internal input iterations. U cases are :126 and :313.
- 報告（未検証）: 007 — implementation-tasks/summaries/2026-11/19/20261119T144915Z-test-audit-web-batch-007-slot-1-attempt-01.md:12,26-52. tests/human-gates/render.integration.test.ts:66: 27/27 A=23 U=4. U cases :302, :328, :338, :383; :338 has the reported indexOf/-1 weakness. Other loops are within registered cases, including the four execution order combinations at :692.
- 報告（未検証）: 008 — implementation-tasks/summaries/2026-11/19/20261119T145159Z-test-audit-web-batch-008-slot-1-attempt-01.md:12,25-36. tests/invite-acceptance/api.test.ts:16: 10/10 A=10; tests/invite-acceptance/logic.test.ts:11: 2/2 A=1 U=1. Batch 12/12 A=11 U=1; U is logic.test.ts:20. API loops at :174 and :197 are within-case inputs.
- 報告（未検証）: 009 — implementation-tasks/summaries/2026-11/19/20261119T145447Z-test-audit-web-batch-009-slot-3-attempt-01.md:12,24-43. tests/invite-acceptance/render.integration.test.ts:207: 16/16 A=16; tests/last-project.test.ts:5: 1/1 A=1; tests/manual-integration-confirmation/api.test.ts:20: 1/1 A=1. Batch 18/18 A=18. render.integration.test.ts:553 loops over three inputs inside one case.
- 報告（未検証）: 010 — implementation-tasks/summaries/2026-11/19/20261119T145645Z-test-audit-web-batch-010-slot-3-attempt-01.md:12,25-39. tests/manual-integration-confirmation/interaction.integration.test.ts:93: 5/5 A=5; tests/preview/fixtures.test.ts:17: 9/9 C=1 U=8. Batch 14/14 A=5 C=1 U=8. Source tests/preview/fixtures.test.ts:17-28 confirms the nested role/scenario loops are within one case, not 15 registrations; C is :86, and the eight other fixture cases remain U.
- 報告（未検証）: Duplicate normalization: the 18 listed source files occur only once in this ledger; no listed report supplies a B-classified case. A B determination requires coverage of the entire registered case, including all meaningful assertions and inputs, by a specific stable alternate at the same boundary and fault; partial assertion or layer overlap is insufficient. Search of explicit test-module imports found the separate wrapper tests/request-contract-approval-scope.test.ts:1-6 importing request-contract-approval/scope.integration.test.js, but neither source is in batches 001–010. This is a cross-path duplicate-execution risk, not an additional case in this ledger; dynamic or indirect imports beyond the search remain uncertain.
- 報告（未検証）: Execution pathways: package.json:16-17 runs compiled top-level tests in npm test; .github/workflows/ci.yml:59-71 conditionally collects nested compiled *.test.js after prior checks and render compilation. Top-level and nested discovery are different pathways, not evidence that the tests actually ran; an imported wrapper can cause a separate execution even when source declarations are counted once. Execution exclusion is independent of intrinsic case value and must not be inferred from A/C/U or D=0. Container/file nodes, if reported by a runner, are not included in these 204 case nodes.
- 報告（未検証）: Scope and uncertainty: the ten summaries report completed outcomes, but the present ledger is explicitly partial in repository coverage and evidence depth. Full current HEAD, actual CI history, runtime node/container counts, all alternate tests and indirect wrapper imports were not independently verified. The starting status supplied by the user identifies baseline 5583733, not proof of current file identity. No incomplete task was retried, replaced, or reclassified.

## Follow-up

- If a more definitive ledger is needed, separately verify current source revision, indirect imports and complete registered-case counts without treating this partial result as a whole-repository inventory.
- Resolve the 20 U classifications against applicable contracts and stable full-case alternatives; do not collapse them into B or another category without supporting evidence.
