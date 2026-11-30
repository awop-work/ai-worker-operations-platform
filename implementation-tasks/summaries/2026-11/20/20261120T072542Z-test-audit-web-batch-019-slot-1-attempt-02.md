# test-audit-web-batch-019 実行Summary

- Task: test-audit-web-batch-019
- Worker: slot-1
- Attempt: 652b9dfd-2357-4323-87a6-fdf701888c0d
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-20T07:25:42.816Z

## 実行結果

Static, read-only audit: 20 test declarations register 21 runtime cases. Primary categories: A=18, U=3, B=C=D=E=F=0. Classification reflects meaningful behavior, not proof that an unexamined alternative does not exist. Execution status and test value are separate dimensions: a valuable test may also be unreachable in CI. No tests were executed and no repository files were changed. The supplied starting status identifies commit 5583733; the complete baseline hash and current working tree were not independently verified.

## 変更Path

- なし

## 検証

- Static inspection of target, tsconfig.test.json, tsconfig.test-render.json, package.json, .github/workflows/ci.yml, related tests and requirements/08-maps.md: Completed; no test execution or external connections. CI runtime success and exact current Git HEAD remain unverified.

## Findings

- 報告（未検証）: Execution: package.json:16-17 compiles tests/**/*.ts via tsconfig.test.json:13, but its node --test glob selects only top-level emitted tests. .github/workflows/ci.yml:59-71 subsequently compiles TSX tests, collects nested dist-test/tests/**/*.test.js and runs them. The target .ts file is emitted by the earlier compilation and is eligible for the later collection, conditional on all preceding steps succeeding. Static configuration does not prove a CI run occurred or passed; no D classification is justified.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:73 — A — 'Project Maps renders distinct map tabs, saved Version metadata, graph details, Evidence, and Draft scope': checks baseline metadata, tab accessibility, repository content, absence of secret/path text, and draft overlay across baseline/codeGraph/impact. The three-tab loop is inside one registered test, not three cases; some assertions also check copy/layout details.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:133 — A — Viewer: checks the initial-analysis UI, usable repository selector and absence of admin analysis-options requests. This tests presentation/request behavior, not server-side authorization.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:162 — A — selected repository baseline: repository-2 shows commit-b and awop-web and excludes commit-a, protecting against displaying another repository's representative version.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:180 — A — analysis-capable Member: checks submission guidance and control availability, including disabled confirmation. It does not execute or establish server authorization.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:205 — A — empty Map 0 versus DRAFT_NOT_CREATED: renders distinct empty/draft-not-created messages and suppresses update metadata. Both inputs occur within one case.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:238 — A — failed page read: checks alert, heading hierarchy, failure guidance and native retry button; it does not activate retry.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:257 — U — UUID-containing repository name and confirmation: checks name versus labeled identifier in direct StartDialog rendering, readonly confirmation text and no AI usage; page assertion only checks progress UI. Current reachability of that direct dialog path and equivalence to other interaction tests are not established.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:292 — A — persisted progress rendering: six state/phase/label inputs (QUEUED/null, RUNNING/RESOLVING, RUNNING/ANALYZING, PUBLISHING/PUBLISHING, FAILED/FAILED, EXPIRED/ANALYZING) check stages, timestamps and stale-warning distinction; null progress checks absent details. They are one registered case.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:316 — A — parser accepts legacy progress absence and rejects six malformed inputs: empty binding ID, STOPPED state, invented phase, invalid startedAt, date-only lastReportedAt, and unsafe failure text. The loop is one case and assert.throws does not constrain error type.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:326 — A — freshness function: checks 59,999/60,000/60,001 ms boundary and terminal DRAFT_REVIEW, FAILED and EXPIRED suppression. tests/project-maps/interaction.integration.test.ts:648 exercises elapsed freshness through polling but does not assert the same exact millisecond boundary.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:338 — U — expired automatic analysis: checks localized expiry, no raw EXPIRED and no manual start. tests/project-maps/render.integration.test.ts:292 also checks the expired label, but does not check all the same negative outputs; current unique value of this combination is uncertain.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:357 — A — progress modal: uses a stateful render shim and fake timer to check Escape dismissal, remaining dismissed during polling, reopening, draft-review transition and timer/key-handler cleanup. Related interaction tests at tests/project-maps/interaction.integration.test.ts:1136 and :1183 cover overlapping polling and draft transitions, but do not establish equivalence for every asserted behavior, including explicit reopen.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:408 — U — draft review: checks no metadata inputs or optional audit fields and zero-based version 0 displays as 1. tests/project-maps/interaction.integration.test.ts:196 covers absent input/save and confirmation in DraftEditor, but not page-level revision display or all omitted labels.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:417 — A — graph import relation renders node names and accessible graph; CONTAINS-only relations instead yield empty dependency message. Two relation inputs are within one case.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:432 — A — impact history: selected repository version is displayed and another repository's version is omitted.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:446 — A — repository tree: three nested/native folder disclosures, file-only presentation, initially closed folders and empty-folder message. This validates accessible structure and user-facing hierarchy, not real browser interaction.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:466 — A — generated case 'MEMBER renders safe stages, report times and stale warning without Runner setup': six state/phase inputs match the list at :292; checks localized stages, report time, stale warning and exclusion of admin setup/start UI. Admin-only options API throws if called.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:466 — A — generated case 'VIEWER renders safe stages, report times and stale warning without Runner setup': same six inputs and assertions for VIEWER. The role loop registers two cases; the inner stage loop does not register additional cases.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:491 — A — automatic registration analysis across PROJECT_ADMIN, MEMBER and VIEWER: no manual start control, automatic-analysis copy, and no start API invocation during render. Role iterations are within one case.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:500 — A — progress-only dialog for PROJECT_ADMIN, MEMBER and VIEWER: checks modal accessibility, analyzing stage and absence of start/Runner controls; the three roles are iterations inside one case.
- 報告（未検証）: tests/project-maps/render.integration.test.ts:513 — A — explicit access-denied page: API ACCESS_DENIED result renders a permission message. This is a UI error-state test, not a server authorization test.
- 報告（未検証）: Evidence context: requirements/08-maps.md:72-74 defines graph facts and Web relationship views; requirements/08-maps.md:134-138 specifies repository selection, admin start/confirmation and periodic progress refresh. No B or E is asserted without a specific alternative covering the same input boundary, observed result and fault; no F is asserted without compatibility and dynamic-reference evidence.

## Follow-up

- なし
