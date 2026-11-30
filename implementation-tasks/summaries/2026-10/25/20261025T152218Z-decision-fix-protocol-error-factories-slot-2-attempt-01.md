# decision-fix-protocol-error-factories 実行Summary

- Task: decision-fix-protocol-error-factories
- Worker: slot-2
- Attempt: 60a4cd66-7868-4363-b6c0-e4fed40b4eaa
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-10-25T15:22:18.446Z

## 実行結果

Prepared the local Protocol API candidate. Replaced all 14 constructor families with nonconstructible arrow factories and structural types, added the specified issuance guards, retained aliases and the operation helper, updated nine existing tests, added the strict public-declaration fixture, and documented the constructor API migration. Preserved existing dirty changes. Consumer compatibility and immutable-pin integration remain Root-owned gates.

## 変更Path

- README.md
- common/contracts.ts
- common/internal-api-contract.ts
- common/operation-identity.ts
- common/operation-validation-error.ts
- runner-api/clarifying-contract.ts
- runner-api/pairing-client.ts
- runner-api/planned-task-impact.ts
- runner-api/remote-cancel-post-revert-confirmation.ts
- runner-api/remote-cancel-transport.ts
- runner-api/runner-protocol-contract.ts
- runner-api/runner-transport-contract.ts
- runner-api/task-checkpoint-receipt.ts
- runner-api/task-contract-schema.ts
- runner-api/task-transport.ts
- runner-api/task-workflow-contract.ts
- tests/boundary-entrypoints.test.ts
- tests/clarifying-contract.test.ts
- tests/error-api.types.ts
- tests/internal-api-contract.test.ts
- tests/operation-identity.test.ts
- tests/planned-task-impact.test.ts
- tests/result-event-delivery.test.ts
- tests/shared-contracts.test.ts
- tests/task-contract-schema.test.ts
- tests/task-transport.test.ts

## 検証

- npm run typecheck: PASS.
- node_modules/.bin/tsc --ignoreConfig --noEmit --strict --target ES2022 --module NodeNext --moduleResolution NodeNext tests/error-api.types.ts: PASS against built public declarations; covers all 14 families, structural types, aliases, guard narrowing and rejected new signatures.
- npm test: PASS: 206 tests; 0 failures, cancellations, skips or todos.
- npm pack --dry-run --ignore-scripts: FAILED with EPERM accessing the default npm cache. No permission or ownership changes made.
- npm_config_cache=[local path omitted] npm pack --dry-run --ignore-scripts: PASS using the permitted temporary cache: 74 package files. No installation or publication.
- node --experimental-strip-types [local path omitted] PASS: independently built original Source; 354 argument/descriptor comparisons across 14 families matched. All 12 entrypoints retain their 1,011 existing runtime exports.
- node --experimental-strip-types [local path omitted] PASS: nonfactory Source tokens unchanged across 15 owners; all 55 original test cases in the nine affected tests retained with only intended matcher migration. Unrelated files unchanged; obsolete machinery absent; public declaration resolution targets dist.
- node --experimental-strip-types [local path omitted] PASS: all 72 actual dist files match fresh compiler emits, with no stale or missing outputs. Original and applied snapshots verified; manifests, compiler options and dependency inputs saved privately. Handwritten tooling was strictly checked before execution.
- git diff --check: PASS.

## Findings

- 報告（未検証）: Seven public guards and the private post-Revert guard use separate WeakSets without inspecting unissued metadata. Tests cover lookalikes, inherited objects, accessors, hostile/revoked proxies, module-copy identity limits, native metadata, nonconstruction, same-object rethrows and safe public-payload fallback.
- 報告（未検証）: The eight existing native factories and structural-only Error type remain unchanged. Validator order, versions, identifiers, digests, DTO/persisted formats and legacy exports are preserved. Package metadata, consumer pins, installed dependencies, existing extraction/Node/CI changes and all four untracked extracted modules were preserved.
- 報告（未検証）: Full-file placement and obsolete-path review completed. Factories and issuance guards remain beside their existing metadata owners; no module split or replacement framework was added. Before/after line counts are recorded in [local path omitted]
- 報告（未検証）: Private evidence directory: [local path omitted] Contains original/applied Source and actual emits, independently rebuilt original emits, fresh candidate emits, options, dependency manifests, resolution traces and full validation logs.
- 報告（未検証）: Candidate inventory SHA-256 values: Source (36 files) 264ee80a7580a28b0209a3499ed41f19b4ccc1b6583543dc0b0977b82afb3333; build (72 files) cd2ef3172ed972f3aca2c3dd079e16aa8cff401f2d153474890e50a461d40411; package metadata/export targets (25 files) d25f0c4ad57b440f0f7c43373466f79c940e0c34495e1e398a4a4ff2673687ea. Hash definitions and per-file records are in candidate-hashes.json and applied-manifest.json.
- 報告（未検証）: No consumer repository was accessed or changed. Protocol test success does not establish Control Plane, Runner or Web candidate compatibility. No commit, push, service connection, signing, release or publication occurred.

## Follow-up

- Root: migrate the registered Control Plane cohort: src/app/api/runner/v1/commands/claim/route.ts; src/app/api/runner/v1/messages/route.ts; src/control-server/persistence/clarifying-question-repository.ts; src/control-server/persistence/task-contract-repository.ts; src/control-server/persistence/task-contract-version/store.ts; src/control-server/persistence/contract-draft/contract-draft-repository.ts; src/control-server/request/supervisor/requester-runner-supervisor-dispatch.ts. Update tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts, tests/unit/task-contract-schema.test.ts, tests/unit/awop-05-02-pairing.test.ts, tests/integration/awop-03-04-task-contract-scope-evidence.test.ts and tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts using the registered guard/factory changes.
- Root: migrate Runner src/runtime/cli-adapters/local-cli-adapter.ts, src/runtime/cli.ts and src/transport/transport-session.ts. Update tests/unit/request-intake-conversation.test.ts and tests/unit/awop-05-05-transport-session/message-authorization.test.ts, including the future-generation envelope case. Preserve cause sanitization and existing schema/generation mappings.
- Root: validate actual isolated candidate package copies and record type/runtime resolution. Control Plane gates include typecheck:web:run, typecheck:repository-remaining, typecheck:control-plane-tests, scoped lint, changed unit tests and both changed DB integration tests with RUN_DATABASE_INTEGRATION=1 and zero skips. Runner gates include typecheck, test:compile, targeted request-intake-conversation/message-authorization/awop-05-02-cli tests, then applicable final test/build/CI integration and distribution checks. Web candidate compatibility remains unverified.
- Root: select and approve an actual immutable candidate revision before updating Control Plane/package.json, Control Plane/package-lock.json, Runner/package.json and Runner/package-lock.json. The registered current pin 4d3c33f1676cbf0bb2d41d49f6e22bc3c9585c7f lacks the guards. Web may retain its existing pin. Obtain applicable commit/pin authorization; derive revision/integrity values from the actual candidate. Release and package-version decisions remain separate.
