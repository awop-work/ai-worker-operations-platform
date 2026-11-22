# test-audit-web-batch-019 実行Summary

- Task: test-audit-web-batch-019
- Worker: slot-3
- Attempt: 29137547-81fd-46c0-83bc-5d795f687d90
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-11-19T15:14:14.512Z

## 実行結果

Static, read-only audit: 20 test declaration sites register 21 runtime cases. Provisional primary counts: A 17, U 4; B/C/D/E/F 0. A indicates important observed coverage for which no equivalent was established, not proof that no equivalent exists. U cases need contract or duplication investigation. Execution status and test value are independent: no case was classified D merely because its CI execution depends on prior steps.

## 変更Path

- なし

## 検証

- Static inspection: target file, package.json, CI workflow, test tsconfigs, related tests and selected requirements: 20 declaration sites, 21 registered cases inferred; tests not executed. CI execution conditional on successful prior compilation/check steps.

## Findings

- 報告（未検証）: CI: package.json:16-17 compiles tests/**/*.ts via tsconfig.test.json:13, then runs only dist-test/tests/*.test.js. .github/workflows/ci.yml:59-71 subsequently compiles tsconfig.test-render.json:10 (tsx only) and finds nested emitted *.test.js. Thus the target .ts is collected through the earlier compilation, conditional on preceding steps succeeding and outputs remaining; npm test alone does not execute it. This is static reasoning, not a CI run. No evidence establishes D or a permanently unmet CI condition.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:73 — A: baseline headings, tabs, selected panel, refresh accessibility, repository metadata, privacy and draft suppression. One test loops through initialTab baseline/codeGraph/impact, checking draft scope, version, hidden maps, refresh count and panel ID. Many assertions combine flow coverage with fragile presentation/order details.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:133 — A: VIEWER rendering hides start, keeps repository selection available and avoids analysis-options read; confirmation text is present, not asserted disabled. UI checks are not server authorization.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:162 — A: selecting repository-2 displays its commit-b and repository name, not representative commit-a.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:180 — A: MEMBER sees submission and disabled confirmation, with no manual start or save; the test does not invoke submit or prove authorization.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:205 — A: distinguishes empty Map 0 from DRAFT_NOT_CREATED, including distinct empty messages and missing update timestamp.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:238 — A: rejected page load renders an alert, one heading, recovery explanation and retry button; keyboard activation itself is not exercised.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:257 — U: imported StartDialog renders UUID-containing repository name separately from ID, readonly and confirmation text; page assertion only checks progress label. Whether this direct legacy dialog remains reachable and whether equivalent coverage exists require further investigation.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:292 — A: renders stages and stale warnings, time labels, and absent progress details. One runtime test loops QUEUED/null, RUNNING/RESOLVING, RUNNING/ANALYZING, PUBLISHING/PUBLISHING, FAILED/FAILED and EXPIRED/ANALYZING; terminal and active records have different warnings.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:316 — A: parser accepts legacy absent progress and rejects six invalid inputs: empty binding ID, STOPPED state, invented phase, 'today' startedAt, date-only lastReportedAt, unsafe failure text. tests/project-maps/logic.test.ts:315-338 exercises other options errors, not these same inputs.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:326 — A: freshness boundary 59,999/60,000/60,001 ms and terminal DRAFT_REVIEW/FAILED/EXPIRED behavior. interaction.integration.test.ts:648-672 exercises a polling transition, not all exact boundaries and terminal inputs.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:338 — U: expired state displays localized expiry, suppresses raw EXPIRED and manual start. Line 292 also checks expired label but does not establish identical complete observed behavior; line 491 overlaps manual-start suppression under a different fixture.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:357 — A: mock-timer render session exercises Escape dismissal, polling without reopening, manual reopening, transition to draft, and timer/listener cleanup; interaction.integration.test.ts:1135-1163 overlaps dismissal/polling for two roles but does not establish an exact full-flow replacement.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:408 — U: draft version 0 shown as 1 while metadata inputs and audit fields are absent; requirements/08-maps.md:126 supports one-based numbering but :144 describes manual metadata editing. Resolve contract reconciliation before calling absence obsolete or essential.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:417 — A: graph renders node-name import relation, but CONTAINS-only relations yield empty dependency display. interaction.integration.test.ts:1114-1127 tests switching import/call views, not the containment input boundary.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:432 — A: impact history includes selected repository version and excludes another repository's version.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:446 — A: nested directory disclosures, file-only label, collapsed initial state and empty folder display; includes markup-sensitive details.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:466 — A, generated name 'MEMBER renders safe stages, report times and stale warning without Runner setup': six state/phase/label iterations (QUEUED/null, RUNNING/RESOLVING, RUNNING/ANALYZING, PUBLISHING/PUBLISHING, FAILED/FAILED, EXPIRED/ANALYZING); verifies role-facing stage/time, hidden Runner setup and active versus terminal stale warnings.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:466 — A, generated name 'VIEWER renders safe stages, report times and stale warning without Runner setup': same six inner iterations and assertions, with a distinct role input. These are two registered cases, not twelve; :292 overlaps stage labels but lacks these role-specific Runner-setup assertions.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:491 — U: one case iterates PROJECT_ADMIN/MEMBER/VIEWER, asserting automatic-analysis copy, no manual start button, and no start API call during render. This does not itself test registration or automatic scheduling. requirements/09-interface-and-artifacts.md:87 specifies automatic reservation, while requirements/08-maps.md:134-136 specifies explicit start; resolve this apparent specification conflict before deciding contract status.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:500 — A: one case iterates PROJECT_ADMIN/MEMBER/VIEWER and asserts accessible progress-only dialog, analysis stage and absence of manual-start/Runner controls; iteration does not register separate cases.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:513 — A: ACCESS_DENIED page result displays explicit access-denied text; this is presentation of the server result, not a server authorization test.
- 報告（未検証）: Requirements evidence: requirements/08-maps.md:132-146 covers repository selection, refresh, draft and role flows; requirements/09-interface-and-artifacts.md:87,103 covers automatic reservation, 60-second stale warning and polling. Their explicit-start versus automatic-start wording conflicts and cannot be resolved from these excerpts alone.
- 報告（未検証）: No B or E is asserted: the inspected overlapping tests do not demonstrate the same complete input boundary, observed outcome and fault. No F classification is justified without a compatibility and dynamic-reference investigation. No changes later than the supplied baseline were established; current commit was not independently verified.

## Follow-up

- Resolve the conflict between requirements/08-maps.md:134-136 and requirements/09-interface-and-artifacts.md:87, plus draft-edit wording at requirements/08-maps.md:144, against applicable current decisions/tickets.
- Investigate StartDialog reachability and compatibility and compare the complete assertions of U cases against alternate tests before assigning B or F.
- Independently verify the current Git commit and CI execution if permitted; this audit used only static inspection and did not execute tests.
