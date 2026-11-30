# ci-review-control-plane-20261022 実行Summary

- Task: ci-review-control-plane-20261022
- Worker: slot-1
- Attempt: d3bae748-1983-4aa4-8bfa-c6865c092566
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-22T13:53:57.091Z

## 実行結果

Read-only source investigation completed at 93ca4c4 (HEAD 93ca4c41). Confirmed the missing compiled Demo CLI dependency and the one-file correction. No files changed; builds, tests, realDB validation, and timing measurements were not performed.

## 変更Path

- なし

## 検証

- git rev-parse --short=8 HEAD: Returned 93ca4c41.
- nl -ba .github/workflows/ci.yml: Confirmed maintenance-only critical build, the 19 source-test files, gate settings, and unconditional cleanup.
- nl -ba package.json: Traced check preparation, four emitting TypeScript projects, web noEmit, compiled consumers, and the reusable remaining-build command.
- nl -ba tests/integration/awop-11-02-c1-demo-fixture-regression.test.ts: Confirmed the nineteenth workflow test calls runDemoInitialAnalysisFlow; reading its helper confirmed the compiled Demo CLI subprocess dependency.
- git diff --quiet HEAD -- .github package.json tsconfig.json tsconfig.repository-maintenance.json tsconfig.repository-remaining.json tsconfig.control-plane-tests.json tsconfig.import-alias-tool.json scripts tests/integration/awop-11-02-c1 tests/integration/awop-11-02-c1-demo-fixture-regression.test.ts tests/unit/run-compiled-tests.test.ts src: Exited 0: tracked working-tree content in the declared Control Plane scope matches HEAD.

## Findings

- 報告（未検証）: [Observed defect] .github/workflows/ci.yml:62 builds only repository-maintenance. The nineteenth test in the workflow list at lines 75–94, tests/integration/awop-11-02-c1-demo-fixture-regression.test.ts:52, calls runDemoInitialAnalysisFlow. That helper launches Node with dist/repository-remaining/scripts/demo/create-demo-project.js at tests/integration/awop-11-02-c1/demo-initial-analysis-flow.ts:260. tsconfig.repository-maintenance.json:15 emits to a different directory; tsconfig.repository-remaining.json:20,34 owns the required output and CLI source. Running the parent test through Jiti does not generate this subprocess entrypoint. A clean critical job therefore lacks a required artifact; this is a source conclusion, not an executed failure reproduction.
- 報告（未検証）: [Minimal correction] Change only .github/workflows/ci.yml:63 to: run: npm run build:repository-maintenance && npm run build:repository-remaining:compiled. package.json:19 already generates Prisma and builds the alias tool; line 20 compiles remaining and rewrites its imports using that tool. Calling build:repository-remaining instead would rebuild the alias tool unnecessarily. Calling build:repository after maintenance would repeat Prisma, alias-tool and maintenance preparation and add control-plane-tests compilation. The proposed sequence avoids those repetitions while providing both reset and Demo CLIs. No package, tsconfig, fixture, dedicated compiler, source-execution fallback, or additional test is needed.
- 報告（未検証）: [Observed plan 1-B result] package.json:51–53 already makes npm run check generate Prisma once, then emit import-alias-tool, repository-maintenance, repository-remaining and control-plane-tests through build:repository:compiled (line 22). These compiler runs perform type checking with noEmitOnError. Subsequent architecture, file-size, class and test commands reuse compiled outputs through their :run entries; web retains its separate noEmit check and compiled Next build. Adding npm run typecheck would regenerate Prisma and repeat repository checks. Keep check unchanged. This establishes the explicit package-script dependency graph; internal Next/npm lifecycle costs and their timings remain unmeasured.
- 報告（未検証）: [Observed collection behavior] scripts/quality/run-compiled-tests.ts:80–122 discovers compiled tests once, restricts default execution to the three repository output directories, filters registered DB gates in regular mode, then starts one Node test invocation. scripts/quality/database-gate-test-paths.ts:109–123 rejects duplicate normalized gate registrations. tests/unit/run-compiled-tests.test.ts:176,250,276 covers execution, output-directory filtering and empty-selection failure. No additional collection pass or collection rewrite is justified by this investigation. No code is added or replaced by the proposed workflow edit, so file splitting and dead-code removal are unnecessary.
- 報告（未検証）: [Safety and requirements] Preserve the complete 19-file list at .github/workflows/ci.yml:75–94, PR-only critical gate and needs: check, reset-database=true, concurrency=1 and Jiti source-path resolution. Preserve dedicated loopback awop_test setup, migrations and schema checks in .github/actions/setup-database-integration/action.yml:122–246; Node exit-status propagation in .github/actions/run-database-gate/action.yml:79–88; TAP rejection of failures, cancellations, skips and todos in .github/scripts/assert-node-test-tap.awk:8–20; and always() cleanup at workflow line 96. This matches spec implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-35-C0-control-plane-ci.md and the security, integrity and recovery boundaries in spec requirements/10-deployment-and-quality.md §18.1–18.3. No runtime-source sharing is introduced, consistent with spec docs/architecture/system-architecture.md §2.

## Follow-up

- Implementation follow-up: apply the single workflow edit, then use a clean disposable workspace to verify both CLI artifacts and import resolution after the proposed build sequence. Run npm run check and git diff --check on the final change; do not add a separate typecheck.
- Validation follow-up, not executed here: run the existing critical action with the unchanged workflow list of 19 files against a dedicated disposable DB, requiring zero failures and skips. Record comparable before/after build and gate durations with commit and environment. Runtime measurements, CI success, clean-build startup and realDB acceptance remain unknown; this completed report does not complete the implementation ticket.
