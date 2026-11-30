# test-audit-runner-batch-066 実行Summary

- Task: test-audit-runner-batch-066
- Worker: slot-1
- Attempt: aabf2290-769c-409a-88cf-f5b78a9555c0
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T20:33:18.489Z

## 実行結果

Static independent audit: 30 test declarations register 32 runtime tests. Primary runtime-case counts: A=30, B=0, C=0, D=0, E=0, F=0, U=2. No tests executed. A means the case exercises an important externally observable contract or failure boundary; uniqueness is assessed from inspected evidence, not asserted as an exhaustive repository-wide proof. U marks cases whose independent contract value could not be established. Execution status and optimization value are separate and may overlap.

## 変更Path

- なし

## 検証

- Static inspection only: target file, package.json, tsconfig.test.json, .github/workflows/ci.yml, relevant requirements and neighboring test names: Completed; no test execution, no external connections, and no repository changes.

## Findings

- 報告（未検証）: Scope and CI: tsconfig.test.json:3-8 includes tests/**/*.ts; package.json:15,21-22 compiles and selects .test-dist/tests/unit/*/*.test.js; .github/workflows/ci.yml:72-76 invokes compile and unit suite on PR and main push if preceding setup succeeds. No per-test skip or CI gating appears in the target. This establishes intended collection, not actual execution or passing; no D classification follows merely from conditional upstream CI success.
- 報告（未検証）: Requirements context: requirements/08-maps.md:74,130-142,201-221 specify fixed-commit initial analysis, per-repository scope, delegated read-only analysis and Draft boundary. Runner AGENTS.md:13-17 specifies identity, session/generation fencing, journal and safe retry. These support the contract assessments below.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:290 A — failed second journal write leaves STARTED; retry produces RESULT_UNCERTAIN, does not re-analyze, and marks notification. Distinct durable-result failure boundary.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:307 A — failed third journal write leaves delivery unmarked; retry sends the identical recorded result without re-analysis and marks notified. Distinct delivery-marker failure from :290.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:323 U — one registered test loops over finalized return and forged exception. Returned finalized error maps to transport dependency failure; forged exception propagates unchanged; no analysis or sends. Exact mock-created journal outcome may represent an important trust boundary, but its reachability and independent value were not established.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:360 A — concurrent receives converge to one analysis, both receive, draft IDs and repository binding scope are preserved.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:379 A — completed binding after session rotation returns DUPLICATE, replays draft IDs, avoids analysis.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:394 A — new Runner instance reloads durable journal and replays draft including graph and unresolved-call data without re-analysis; restart boundary differs from :379.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:418 A — within one test both stale session and mismatched restore generation reject before analysis or send.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:441 A — changed payload for same binding rejects, with no second analysis or send; operation identity conflict.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:454 A — one registered test loops over incomplete resolver binding and forged named/coded exception containing sensitive text; both safely stop with BINDING_MISMATCH, omit the sensitive path, and replay without analysis.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:472 A — foreign project binding yields PROJECT_SCOPE_MISMATCH, no analysis or draft, one result.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:495 A — foreign repository binding yields REPOSITORY_MISMATCH, no analysis, one result.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:517 A — foreign runner binding yields RUNNER_MISMATCH, no analysis, one result.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:539 A — stale repository-runner binding ID yields BINDING_MISMATCH, no analysis, one result.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:561 A — real local Git remote is replaced after setup; ingress safely stops before analysis and does not expose local root. tests/unit/initial-analysis/repository-binding.test.ts:244 tests replacement during registration, not this later ingress boundary; E/B not established.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:606 A — result send fails on second send, then rotated session recovers durable result without running analyzer again; send failure differs from journal-write failures.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:628 A — rotation while analyzer is blocked prevents old-session send; subsequent replay reports uncertain without re-analysis and sends only under new session.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:679 A — incremental analyzer result is rejected at initial-analysis Draft boundary with ANALYSIS_FAILED and only one result send.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:706 A — progress reports resolving/analyzing/publishing, monotonic sequence and binding/session/generation identities; duplicate receives neither repeat progress nor analysis.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:724 A — one registered test loops over five Git reader inputs: valid different SHA => BASE_COMMIT_MISMATCH; forged coded throw, async throw, non-string and invalid SHA => ANALYSIS_FAILED. Each sends one safe result without private exception text.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:749 A, generated rotation=session — Git base mismatch completing after session rotation is fenced, then recorded mismatch is safely replayed.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:749 A, generated rotation=generation — same mismatch while generation rotates is fenced; next receipt rejects journal operation and sends nothing. This differs from session replay.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:777 A — analyzer exception yields FAILED progress with ANALYSIS_FAILED and excludes sensitive exception content.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:801 A — fake-clock slow analysis verifies 10-second boundary, identical failed-heartbeat retry, sequence advance, analysis completion and timer cleanup.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:844 A, generated rotation=session — progress stops for old session while analysis is pending; stale execution rejects and no results or subsequent progress are sent.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:844 A, generated rotation=generation — equivalent progress fencing for changed restore generation; separate identity boundary.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:871 U — slow heartbeat prevents overlapping progress calls, maximum active count one, then publishing occurs. Observable resource behavior is checked, but evidence inspected does not establish whether non-overlap is independently required or duplicates another equivalent boundary.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:908 A — expired command safely stops without progress or analysis; expiration is a distinct input boundary.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:919 A — first draft send failure gives RESULT_UNCERTAIN FAILED progress after publishing and no repeated analysis; distinct progress failure reporting.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:936 A — initial progress send failure retries identical report and then progresses without restarting analysis; identity/retry boundary differs from timed heartbeat at :801.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:947 A — unresponsive progress sender is aborted, does not multiply requests or block eventual received result, and remains stopped after further clock advance.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:986 A — differing repository-runner binding in accepted scope rejects before analysis or sends; scope check differs from resolver binding in :539.
- 報告（未検証）: tests/unit/initial-analysis/runner.test.ts:994 A — forged payload digest rejects before analysis, transmission, or journal receipt; checks journal remains empty.
- 報告（未検証）: Expansion accounting: :749 and :844 each register two cases via ['session','generation']; 28 other declarations register one case each. Internal iterations at :323 (2), :454 (2), :724 (5) and :418 (2 sequential conditions) are assertions inside one registered case each, not extra node:test cases. A failure in an earlier iteration can prevent later iterations from running.
- 報告（未検証）: Baseline limitation: supplied initial git snapshot reports abbreviated ceec19c, consistent with the coordinator-provided full baseline ceec19caf5a86c11c8bd5c9709473338aa5586ae; no later change is evident from supplied snapshot, but live HEAD and working-tree state were not independently checked with a command.

## Follow-up

- なし
