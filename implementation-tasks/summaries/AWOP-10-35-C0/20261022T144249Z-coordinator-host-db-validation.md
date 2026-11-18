# AWOP-10-35-C0 Host database validation

- Worker: coordinator
- Attempt: remaining validation for 9b58b260-f6e1-4fa9-9353-a4d1539770b6
- Outcome: completed (validation scope)
- Execution Repository: control-plane
- Updated At: 2026-10-22T14:42:49.817082+00:00

## Result

All 19 critical database files passed: 89 tests, 89 pass, 0 fail/cancelled/skipped/todo. The previously failing synthetic Demo regression passed. A new isolated loopback awop_test container used the existing postgres:16-alpine image. Only that owned container was removed afterward; the development database was not used.

## Changed paths

No further product or test changes. Validated existing repair in `.github/workflows/ci.yml` at base 93ca4c41936eb79ef1723899aabe3c2238b3f7de.

## Validation

- Workflow SHA-256: 00910418e6a1dfb4f747af7699ff3df9b31c8219b0461e07e1f2059f97ec248f.
- Clean tracked-source copy excludes environment files. Existing dependencies and same-schema Prisma client were borrowed read-only; job-local alias, maintenance and remaining outputs were compiled separately. No borrowed node_modules changes.
- Existing action database-target guard, migrations and schema/migration ownership checks passed. DATABASE_URL was scoped to migration, preserving the reset guard against development database reuse.
- Existing run-database-gate body and unchanged 19-file inventory used Jiti, concurrency 1, reset=true and original TAP assertions. Gate duration: 277.881 seconds.
- TAP SHA-256: 8a642f52ed7e0775a08aa57e1ba6e6c6d344896cd93024ae82b4ce49c48d533a. Redacted diagnostics and typechecked TypeScript validation tools remain in common runtime.
- Reused child evidence for the same unchanged final diff: clean CLI artifacts, npm run check exit0 (2185 tests:1935pass/250 ordinary skips/0fail), lint/build and git diff --check. Those successful broad checks were not rerun.

## Findings

Maintenance-only preparation reproduced missing Demo CLI. Remaining:compiled restored the compiled entrypoint without rebuilding all test artifacts, and the exact real-database regression now passes. No test deletion/source-execution fallback was used. This is local validation, not final hosted CI or a comparable hosted speedup measurement.

## Follow-up

The current child report is still partial because its sandbox could not access Docker. Collect it as changes_requested, then use a verify attempt to compare the final diff with this successful host evidence and prior child checks. Do not rerun unchanged successful suites. No commit or push.
