# decision-fix-cp-map-canonical-evidence-projection 実行Summary

- Task: decision-fix-cp-map-canonical-evidence-projection
- Worker: slot-1
- Attempt: bccc679b-2af6-4564-8224-967743556518
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-25T01:33:24.810Z

## 実行結果

Implemented validated unchanged-copy canonicalization in the existing mapping owner. Evidence references expose canonical originals once, and edges resolve through the same lineage. Distinct proofs and approved applications remain separate. Persisted copies, reader filters, transaction/repair logic, Error family and original test assertions are unchanged. Local validation passed; root-owned DB gates remain outstanding.

## 変更Path

- src/control-server/persistence/project-map-read-model-mapping.ts
- tests/project-maps/map-read-api.test.ts

## 検証

- JITI_TSCONFIG_PATHS=false node --import ./node_modules/jiti/lib/jiti-register.mjs --test [local path omitted] Immutable original snapshot: 8 passed, 0 failed, 0 skipped.
- node [local path omitted] regression-selected: With required selection fields added but original projection logic retained: strict consumer checking passed; 8 original tests passed and all 6 new regressions failed, with 0 skips. The duplicate regression exposed both copy-1 and evidence-a.
- node [local path omitted] applied: Final immutable snapshot: 14 passed, 0 failed, 0 skipped. Actual mapping, reader, API and test import closure passed strict checking using both tsconfig.control-plane-tests.json and tsconfig.repository-remaining.json settings. Emitted imports used the existing alias rewriter and Jiti loader.
- node_modules/.bin/tsc --ignoreConfig [local path omitted] --strict --module NodeNext --moduleResolution NodeNext --target ES2022 --types node --typeRoots ./node_modules/@types --skipLibCheck --outDir [local path omitted] --noEmitOnError: Passed strict checking of temporary validation tooling.
- node_modules/.bin/tsc --ignoreConfig [local path omitted] --strict --module NodeNext --moduleResolution NodeNext --target ES2022 --types node --typeRoots ./node_modules/@types --skipLibCheck --outDir [local path omitted] --noEmitOnError: Passed strict checking of temporary audit tooling.
- node [local path omitted] Verified seven cited input hashes, all eight original test bodies byte-identical, unchanged Error family/copier/transaction, and only the two authorized paths changed within the captured import closure. Final source manifest SHA-256: 7b9fbdca5a3f990f8218b5dd2d9f36e7e8c456eeec8fe0c7d428f473d3a83f8d. Verified emitted manifest SHA-256: e48ec63d6e29c46c07c90461bf488001273b98f6d575d3fd497a902af67e32c4.
- node_modules/.bin/eslint src/control-server/persistence/project-map-read-model-mapping.ts tests/project-maps/map-read-api.test.ts: Passed.
- git diff --check: Passed, including the final snapshot.
- ps -o pid,etime,%cpu,rss,command -ax | rg 'validate.mjs|node [local path omitted] Denied by the sandbox. Not bypassed; process inspection was unnecessary for validation.

## Findings

- 報告（未検証）: Reviewed the full owner/test, caller filters, copier/repair, cited evidence and required central skills/references. Compared local helpers with extraction and splitting. Keeping this single projection responsibility in its existing owner avoids another module and cross-file handoffs. Mapping grew from 833 to 920 lines; test grew from 418 to 582.
- 報告（未検証）: Removed the optional safeSummary compatibility type, replaced direct ID-only evidence projection, and removed a redundant per-group duplicate check while retaining global duplicate rejection. Selected digest, ownership and binding fields remain internal to mapping; public DTOs retain explicit sorted/frozen fields.
- 報告（未検証）: Regression coverage includes taskless originals plus copies, multi-hop/reversed input, missing or mismatched provenance, binding/generation/scope rejection, cycles, identical-digest distinct proofs, and approved applications subsequently copied.
- 報告（未検証）: Initial validation preflights failed on TS5112, missing Node types in the temporary web-root configuration, temporary-path CLI/ESM resolution, and fixture fields absent from the original select. Corrected the harness/selection and reran successfully. No DB, service, network, installation, commit or delegation occurred.
- 報告（未検証）: Final mapping SHA-256: 84db7ea2f1a58f3f44e1207c9172898703b6f0bf786571b0de5e9da5f0f6ab3c. Final test SHA-256: 17bd7826421c074fa96e4cfd007c7dfea20bf4ded22c6bee44e9d6827fcc0f4b. Snapshot manifests and logs are retained under [local path omitted]

## Follow-up

- Root must run the actual current taskless baseline confirmation DB gate and existing baseline persistence/repair proof-copy DB gate on a dedicated test DB, with zero mandatory skips, checking rollback, idempotency and canonical original IDs.
- Root should review the actual delta against the captured baseline; broader final Control Plane regression remains separately owned.
