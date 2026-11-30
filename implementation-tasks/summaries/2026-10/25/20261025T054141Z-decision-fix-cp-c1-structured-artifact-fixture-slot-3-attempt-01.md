# decision-fix-cp-c1-structured-artifact-fixture 実行Summary

- Task: decision-fix-cp-c1-structured-artifact-fixture
- Worker: slot-3
- Attempt: 983ee09e-00be-4721-9319-24372c686df0
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-25T05:41:41.579Z

## 実行結果

Corrected only the C1 positive Artifact fixture: JSON.stringify({ outcome: "PASSED" }), VALIDATION kind, application/json media type, and the corresponding persisted-kind expectation. Four line replacements; all unrelated bytes remain identical. Payload digest and production body digest/size calculations remain unchanged. Static validation passed; required DB gates remain for Root.

## 変更Path

- tests/integration/awop-05-11-c1-task-transport.test.ts

## 検証

- node node_modules/typescript/bin/tsc [local path omitted] --strict --target ES2022 --module NodeNext --moduleResolution NodeNext --skipLibCheck --types node --typeRoots './node_modules/@types' --outDir [local path omitted] Initial tooling check failed with TS5112: installed TypeScript requires --ignoreConfig when specifying files.
- node node_modules/typescript/bin/tsc --ignoreConfig [local path omitted] --strict --target ES2022 --module NodeNext --moduleResolution NodeNext --skipLibCheck --types node --typeRoots './node_modules/@types' --outDir [local path omitted] Passed, exit 0. Temporary TypeScript tooling strictly checked.
- node [local path omitted] capture: Passed. Original C1 and transport hashes matched historical bindings; captured original test and read-only guards.
- node [local path omitted] strict: Passed, zero diagnostics. C1/C3 roots confirmed owned by tsconfig.control-plane-tests.json; existing strict settings checked 662 source files. Frozen 671 compiler inputs, verified stable during capture; manifest SHA-256 fbe3632cdb639a0f59582f38e4aeda87ac22c7b87b61768ceee82dbe0d80389a. No product/test source executed.
- node node_modules/eslint/bin/eslint.js tests/integration/awop-05-11-c1-task-transport.test.ts: Passed, exit 0.
- git diff --check: Passed, exit 0.
- diff -u [local path omitted] tests/integration/awop-05-11-c1-task-transport.test.ts: Expected exit 1: exactly four line replacements across two hunks. All unrelated assertions byte-identical.

## Findings

- 報告（未検証）: C1 original SHA-256: ddb67bc1e2f675c84bf286d3b0e3b3789727a05f89753cd90c9284ef765219f6. Applied and current SHA-256: 061afc64388af27d96917259169807be19f10013e6674a0f87aa40173de97f23.
- 報告（未検証）: Preserved historical TASK_TRANSPORT_INGRESS_REJECTED evidence at automaticArtifactInput:1403 from C1:840. All four supplied evidence resources remain unchanged.
- 報告（未検証）: C3 remains unchanged at SHA-256 7735523961034343e63d7f70d431a218f7bc47b2f2c35723fc7070d3fb387595, including attachment/confirmation rejection and zero-write assertions. Production transport remains at historical SHA-256 611aa8ab586ff5a1878d119f99858956feb5f1cccddb0b15042c12144e60210a.
- 報告（未検証）: Retained duplicate Artifact submission, scoped lookup and single-audit assertion, Session/claim atomicity, restart persistence, authorization, Lease observations, duplicate Result ACK/version repair, sanitized summaries, revocation and closed-session rejection.
- 報告（未検証）: Complete C1 file inspected: 1111 lines before and after. No split or helper needed for the local fixture replacement; obsolete positive attachment values removed. No unrelated files edited, delegation, external connections, DB execution, install or commit.

## Follow-up

- Root must review the complete delta and run the full C1 dedicated real-DB gate plus existing C3 production Artifact gate with zero mandatory skips. Confirm exactly one scoped Artifact/audit after duplicates and no writes for rejected attachments. Broader final CP regression remains separate.
