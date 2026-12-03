# parity-cp-load-ops 実行Summary

- Task: parity-cp-load-ops
- Worker: slot-3
- Attempt: 80ac7a09-c7a7-4706-bef0-42ac2d6fff87
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T11:14:42.650Z

## 実行結果

Static inventory at 26d9455 and 81a55d6: the old TypeScript tools persist unchanged, including tools still invoked by CI. The Rust release packages awop-control-plane and awop-db; awop-db provides a concrete migration-application counterpart, but the inspected release binaries do not provide equivalent standalone load, demo creation, test-database reset, or TypeScript quality commands.

## 変更Path

- なし

## 検証

- Read-only git ls-tree, git show, git grep and git diff for the declared paths at 26d9455 and 81a55d6: Completed. No project script, test, database operation, or network request was executed.

## Findings

- 報告（未検証）: Observed release ownership: 81a55d6:crates/awop-control-plane/src/bin/awop-package-release.rs packages bin/awop-control-plane and bin/awop-db, along with migrations. awop-package-release is a build-time packager, not a packaged load, demo, or quality command. Its exact invocation is awop-package-release <repository> <release-binaries> <new-output-directory>.
- 報告（未検証）: Observed standalone load entries: 26d9455:scripts/load/run-synthetic-load.ts runs synthetic profile and health measurements; run-staging-database-measurement.ts orchestrates bounded database measurements. Both files and their support tree persist unchanged at 81a55d6. The documented entry names are node --import ./node_modules/jiti/lib/jiti-register.mjs scripts/load/run-synthetic-load.ts and node --import ./node_modules/jiti/lib/jiti-register.mjs scripts/load/run-staging-database-measurement.ts. No corresponding released Rust load command appears in the inspected binary inventory.
- 報告（未検証）: Observed load support, rather than standalone entries: scripts/load/authenticated-command-claim-measurement.ts, authenticated-command-result-measurement.ts, authenticated-remote-cancel-measurement.ts, authenticated-runner-heartbeat-measurement.ts, database-artifact-measurement.ts, database-queue-dispatch-measurement.ts and health-api-measurement.ts expose measurement functions. authenticated-queue-route-contract.ts, authenticated-remote-cancel-contract.ts, staging-database-measurement-contract.ts, staging-database-measurement-process.ts, staging-database-measurement.ts, synthetic-load-data.ts and synthetic-load.ts supply contracts, orchestration or data. README.md, staging-health-profile.example.json and tsconfig.json provide documentation and configuration. These persist at 81a55d6; persistence alone does not establish Rust parity or production capacity evidence. The README also documents separate opt-in tests/load commands.
- 報告（未検証）: Observed demo ownership: npm run demo:project:create invokes scripts/demo/create-demo-project.ts through the compiled repository-remaining output. npm run test:demo:acceptance and npm run test:demo:acceptance:compiled own the separate demo acceptance test. These entries remain in 81a55d6:package.json, and 81a55d6:.github/workflows/ci.yml builds the demo tool for critical database gates and includes a demo fixture regression. No released Rust demo-project creation command is present in the inspected binaries.
- 報告（未検証）: Observed database match: npm run db:migrate invokes Prisma migrate deploy; its concrete Rust migration-application counterpart is awop-db apply-local <prisma/migrations>. Rust additionally exposes awop-db status-local, check-local and plan-local with <prisma/migrations>, plus apply-planned-local <prisma/migrations> <plan.json>. The names establish related migration ownership, not identical operational semantics. npm run db:migrate:dev, db:validate and db:generate remain Prisma development/schema/client tools; no exact released Rust counterparts are identified.
- 報告（未検証）: Observed database test reset: npm run db:test:reset and db:test:reset:compiled invoke scripts/database/reset-test-database.ts, which checks a dedicated local awop_test target and runs Prisma migrate reset. It persists at 81a55d6 and the CI critical database gates request reset. awop-db apply-local applies migrations and is not an equivalent destructive test reset; no Rust reset command is present in the inspected awop-db CLI.
- 報告（未検証）: Observed other released database administration commands, without assigning unsupported old script matches: awop-db check-drain-local; init-project-deletion-ledger-local; reconcile-project-deletion-local <project>; export-backup-project-state-local <new-output>; export-backup-local <project> <generation> <approval.json> <new-output>; inspect-backups-local <project>; scheduled-backup-local <project> <schema-version> [last-attempt-ms]; capture-backup-local <project> <backup> <schema-version>; restore-backup-local <project> <backup> <schema-version> <previous-generation>; and restore-backup-file-local <project> <backup> <schema-version> <previous-generation> <encrypted-file>. Source: 81a55d6:crates/awop-control-plane/src/bin/awop-db.rs and awop_db/backup_cli.rs.
- 報告（未検証）: Observed quality entries at both revisions: npm run check:architecture and check:architecture:run use check-architecture-boundaries.ts; check:file-size and check:file-size:run use check-file-sizes.ts; check:no-classes:run uses check-no-typescript-classes.ts; build:import-alias-tool and rewrite:imports use rewrite-import-aliases.ts; test:run and test:run:regular use run-compiled-tests.ts; build:database-gates uses build-database-gate-tests.ts, supported by database-gate-test-paths.ts. npm run check combines preparation, those checks, lint, TypeScript checking, regular tests and web build. All corresponding scripts persist unchanged at 81a55d6.
- 報告（未検証）: Observed quality ownership in 81a55d6:.github/workflows/ci.yml: npm run check and npm run build:database-gates remain active for the TypeScript tree. Rust CI separately runs cargo fmt --all -- --check, cargo clippy --workspace --all-targets --locked --offline -- -D warnings, cargo test --workspace --locked --offline, and cargo build --workspace --release --locked --offline. These are Rust formatting, lint, testing and build tools, not exact replacements for the TypeScript architecture, size, class, import-rewrite or database-gate tooling.
- 報告（未検証）: Evidence limit: the absence conclusions concern the declared released Rust binary source and package composition, not every possible test helper or command outside the declared read scope. No behavioral equivalence or successful execution was inferred from names alone.

## Follow-up

- なし
