# native-error-project-role-finalizer-audit-20261102 実行Summary

- Task: native-error-project-role-finalizer-audit-20261102
- Worker: slot-1
- Attempt: c6a25eb2-dec1-4bca-b1c7-b2b83b1e70dc
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T21:13:02.792Z

## 実行結果

Verified the three source hashes and traced the principal production boundaries. The review did not establish every generic diagnostic consumer or the framework's handling of startup errors, so it cannot support a complete metadata-removal recommendation.

## 変更Path

- なし

## 検証

- shasum -a 256 on the three targeted source files: Matched the required prefixes: project 16eb4125, role 609b611d, finalizer 5fb5c5ca.
- Read-only source and test searches: Completed; tests were not executed, as required by the task contract.

## Findings

- 報告（未検証）: Observed — Shared identity: src/shared/error-family.ts assigns each family name and tracks issued objects in a WeakSet. Its is predicate requires issuance identity, not merely matching name or code. All three families construct native Error objects; the targeted constructors do not attach a cause or HTTP status.
- 報告（未検証）: Observed — Project Repository: src/control-server/persistence/project-repository.ts:69-94 attaches name, code and optional field. Its transaction catch at lines 967-975 recognizes ownership errors and selected Prisma codes and metadata, converts them to the project ownership-conflict code, and rethrows other errors. Preserve that recognition and the transaction boundary: the input error's own metadata is distinct from the underlying ownership and Prisma metadata used for conflict classification.
- 報告（未検証）: Observed — The production project-creation path in src/auth/server-bootstrap.ts:1786-1814 awaits repository.create without inspecting its error; src/app/api/projects/creation-route-implementation.ts:200-205 catches any rejection and returns PROJECT_CREATE_UNAVAILABLE with HTTP 503. This path does not expose the family name, code, field, identity or cause. Tests nevertheless consume issuance identity and code in tests/integration/awop-02-02-project-transaction.test.ts:354-355 and code in tests/unit/project-repository.test.ts:348-349.
- 報告（未検証）: Observed — Role Permission Repository: src/control-server/persistence/role-permission-repository.ts:21-68 attaches name, code and optional field. Browser authorization converts unexpected repository errors to an authorization invariant in src/control-server/authorization/project-authorization.ts:505-536; Runner authorization catches them and denies in src/control-server/authorization/project-scope-runner.ts:626-651; request authorization catches them and returns empty authorization in src/control-server/request/request-production-composition.ts:424-440. The additional-role assignments route catches list failures and returns 503 at src/app/api/projects/[projectId]/roles/assignments/route-implementation.ts:360-369. These catches do not inspect the repository metadata. readAdditionalRole has no production caller found in src; tests assert code and field in tests/unit/awop-09-21-c15-additional-role-read.test.ts:196-201.
- 報告（未検証）: Observed — Finalizer transport: src/control-server/runner-transport/finalizer-runner-transport.ts:48-86 attaches a family name and code, with fixed messages. The production safety boundary catches all remote exceptions without inspecting them and replaces them with FINALIZER_SAFETY_REMOTE_OPERATION_UNKNOWN at src/control-server/workflow/finalizer/finalizer-safety-audit.ts:750-768. The queue path also calls createFinalizerRunnerCommand before queueing at src/control-server/runner-transport/finalizer-command-queue-transport.ts:254; its failures reach the same safety boundary when invoked through that remote. Tests consume codes and fixed messages in tests/unit/runner-availability-module-boundary.test.ts:54-55,125-128 and tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts:1033.
- 報告（未検証）: Observed — Startup is a separate finalizer path: src/auth/server-production-runtime.ts:935-945 constructs the configured adapter before the runtime owner's start operation. src/instrumentation.ts:500-508 calls that factory without a local catch, so invalid adapter configuration can escape register with its native family metadata. Errors arising inside owner startup instead are sanitized to a fixed Error after cleanup in src/auth/server-runtime-owner.ts:735-752. The repository trace does not establish how the hosting framework logs or classifies an error escaping register.
- 報告（未検証）: Proposal — Keep existing metadata and issuance identity until the remaining generic and startup diagnostic handling is verified. Within the traced request paths, no project or role family metadata is needed for HTTP classification, and no finalizer family metadata is needed by the safety boundary; that observation alone does not establish that deleting metadata is safe. If a later change removes any field or fixed message, update the explicit metadata tests and add coverage for project ownership conflict and rollback, all three authorization failure paths, finalizer unknown-result handling, and invalid configured transport during startup. Preserve fail-closed behavior and avoid logging raw causes.
- 報告（未検証）: Requirements context — requirements/04-workflow.md:176,190 requires current authorization and verified content before finalizer operations; requirements/05-local-runner.md:141 requires current identity and permission checks for Runner messages. These support preserving the observed authorization and safe-stop boundaries, rather than changing behavior solely to simplify error metadata.

## Follow-up

- Complete the bounded search for generic error name, message, code, field, identity, cause, status and logging consumers, including host startup diagnostics, before declaring any metadata unused or proposing exact removals.
- Inspect the remaining applicable requirements and production call chains for project ownership and role reads; verify proposed changes against the named rollback, authorization and startup tests.
