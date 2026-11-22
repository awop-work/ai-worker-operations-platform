# test-audit-control-plane-batch-175 実行Summary

- Task: test-audit-control-plane-batch-175
- Worker: slot-1
- Attempt: e2010a6a-baad-4c88-beb1-9bbaf7ad70fc
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:32:01.862Z

## 実行結果

Static, read-only audit: 15 test declarations register 15 top-level runtime cases: 7 project-scope and 8 repository-runner-binding. Primary classifications: A=14, B=0, C=0, D=0, E=0, F=0, U=1. No registration-generating loops exist; loops inside individual tests exercise multiple inputs but do not register additional cases. A means important distinct boundary in the inspected cases, not a proven absence of every equivalent test across the repository. Execution eligibility and test value are separate and can overlap. No tests were executed.

## 変更Path

- なし

## 検証

- Static inspection of two test files, CI workflow, package scripts, TypeScript build selection, test discovery and relevant requirements: Completed; no test execution or external connection. CI execution and repository baseline were not independently verified.

## Findings

- 報告（未検証）: CI entry: .github/workflows/ci.yml:17-39 runs npm run check for pull_request and workflow_dispatch with RUN_DATABASE_INTEGRATION=0; package.json:22,51-53 builds repository-remaining and invokes test:run:regular; tsconfig.repository-remaining.json:84-85 explicitly includes both files; scripts/quality/run-compiled-tests.ts:44-61,81-86,98-125 discovers compiled tests; scripts/quality/database-gate-test-paths.ts:11-13,126-152 excludes only registered integration paths, not these unit paths. No per-test skip or environment condition appears in either file. This establishes intended CI selection, not proof of a successful CI run; failure of an earlier step can prevent execution.
- 報告（未検証）: Requirements context: requirements/02-project-access.md:111-117 requires server-side Project isolation and nondisclosure; requirements/05-local-runner.md:147 separates Project registration from Runner Owner authorization. Paths under requirements refer to the spec repository; other paths refer to control-plane.
- 報告（未検証）: tests/unit/project-scope.test.ts:33 — A — allows a verified principal, trusted Project Context, finite operation, matching record, and current generation: checks ALLOWED plus principal, project, operation, record project, and generation in returned decision. Positive authorization boundary; no exact equivalent established.
- 報告（未検証）: tests/unit/project-scope.test.ts:45 — U — preserves the verified frozen principal object in an allowed decision: checks ALLOWED, reference identity and frozen state. project-scope.ts:109,194,297-299 uses a WeakSet for trusted principal identity and freezing, so this may protect a security property; whether these exact identity/freeze assertions are essential versus an internal detail needs further consumer and mutation analysis.
- 報告（未検証）: tests/unit/project-scope.test.ts:54 — A — rejects client-created or missing principals and contexts without exposing details: three inputs are forged principal, forged project context, and undefined request; each must produce the identical bare DENIED object. Loop is assertion iteration within one test.
- 報告（未検証）: tests/unit/project-scope.test.ts:66 — A — rejects unknown operations, missing records, cross-project records, and stale generations identically: checks four denied results, finite audit reasons, and explicit PROJECT_MISMATCH and STALE_RESTORE_GENERATION reasons. These are multiple security and stale-input boundaries in one registered test.
- 報告（未検証）: tests/unit/project-scope.test.ts:82 — A — requires both operation and current generation values: loops over undefined operationKey, undefined restoreGeneration, undefined currentRestoreGeneration, and mismatched currentRestoreGeneration=4; all must deny. The mismatch overlaps the stale direction at :71 but missing-field boundaries are additional.
- 報告（未検証）: tests/unit/project-scope.test.ts:96 — A — audit input is finite and rejects secrets, payloads, paths, and extra fields: valid target/reason parse and type guard succeed; four malformed values (invalid reason, extra payload, path as target, extra secret field) must throw and fail guard. Checks constrained safe audit input, not generated tests.
- 報告（未検証）: tests/unit/project-scope.test.ts:118 — A — principal creation validates finite actor kind and opaque actor id: rejects unknown actor kind, path-shaped ID, and whitespace-bearing ID; three throws within one case.
- 報告（未検証）: tests/unit/repository-runner-binding.test.ts:552 — A — authorizes one same-Project Repository Runner Binding and exposes the current read snapshot: checks owner, repository, runner, status, parent status/version snapshots, initial binding version, read equality, and stored binding cardinality. Memory database models repository boundary, not PostgreSQL.
- 報告（未検証）: tests/unit/repository-runner-binding.test.ts:579 — A — re-authorizes and revokes with an atomic expected-version transition: create → revoke v0→v1 → reauthorize v1→v2; stale revoke v1 returns version conflict and retains allowed v2. Checks sequential optimistic-version behavior; mock does not prove real concurrent DB atomicity.
- 報告（未検証）: tests/unit/repository-runner-binding.test.ts:602 — A — rejects a forged same-Project Owner decision before authorize or revoke side effects: forged authorization is rejected for both paths, no creation or update and unchanged row; valid authorization first creates row for revoke check.
- 報告（未検証）: tests/unit/repository-runner-binding.test.ts:625 — A — rejects another user, another Project, and disabled parent records without a binding side effect: checks admin/other-user denial, spoofed ownerUserId invalidity, foreign repository and project mismatch, disabled repository and revoked runner binding, and unauthorized revokes leave existing binding unchanged. These multiple assertions comprise one runtime case.
- 報告（未検証）: tests/unit/repository-runner-binding.test.ts:700 — A — rechecks a revoked Runner and hides an owner mismatch on Read: authorization fails for revoked runner; after restoring paused runner and authorization, mismatching owner read is null and correct owner read succeeds.
- 報告（未検証）: tests/unit/repository-runner-binding.test.ts:722 — A — rejects untrusted scope, non-finite versions, unsafe fields, and unsafe identifiers: checks malformed input containing untrusted scope plus extra token field, invalid versions NaN/Infinity/-1/1.5/string 0, path-shaped repository ID, extra path on read, and no bindings created. The first assertion combines faults and therefore does not independently prove untrusted-scope rejection.
- 報告（未検証）: tests/unit/repository-runner-binding.test.ts:757 — A — rolls back an update that fails after changing the in-memory row: injected post-mutation failure yields unavailable error and preserves ALLOWED/v0; update count confirms the path was reached. The snapshot/restore implementation is the test double at :112-145,364-375, so this does not establish a real database rollback guarantee.
- 報告（未検証）: tests/unit/repository-runner-binding.test.ts:774 — A — device owner setup rejects each unavailable target before binding access: five in-test scenarios cover missing runner, different owner, revoked runner, missing repository, and disabled repository; each returns ACCESS_DENIED and makes zero binding reads. The zero-read assertion is an ordering detail but the denial assertions have independent authorization value.
- 報告（未検証）: Every repository-binding rejection uses errorWithCode at tests/unit/repository-runner-binding.test.ts:537-549, which additionally checks authentic failure-code extraction, resistance to copied/forged errors and safe messages; these are shared assertions, not separate registered tests.
- 報告（未検証）: No B or E classification is asserted without a specific alternate matching boundary/result/fault; no F classification is justified by these observations. No later change was observed in supplied context, but repository HEAD and working tree were not independently verified; baseline 926772ffe2e8b13644de942190671860012db6c7 is coordinator-provided.

## Follow-up

- なし
