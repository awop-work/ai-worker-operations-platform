# decision-fix-cp-stale-recovery-tests-and-principal-fixture 実行Summary

- Task: decision-fix-cp-stale-recovery-tests-and-principal-fixture
- Worker: slot-1
- Attempt: 3b7d1caf-ca13-44fd-a6f5-89328f4b4bba
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-26T05:50:40.006Z

## 実行結果

Removed the two authorized Recovery-dependent tests and replaced the unbranded Principal fixture with real authentication. Targeted checks passed; separate DB gates remain unverified.

## 変更Path

- tests/integration/awop-04-13-result-continuation.test.ts
- tests/unit/awop-09-22-c1/control-command-claim.test.ts

## 検証

- node node_modules/typescript/bin/tsc [local path omitted] --ignoreConfig --module NodeNext --moduleResolution NodeNext --target ES2022 --strict --skipLibCheck --types node --typeRoots ./node_modules/@types --outDir [local path omitted] --noEmitOnError: Passed after correcting initial private-tool TS5112 and TS2339 errors.
- node [local path omitted] capture: Original file hashes matched. Baseline diagnostics: TS2307 at integration:3; TS2741 at unit:84 and unit:122.
- node [local path omitted] build: Final strict build: 72 roots, including all original 69 roots; 734 source files; zero diagnostics; actual emits retained. Only the two authorized inputs changed.
- node [local path omitted] run: Final grouped run: 142 tests, 86 passed, 53 skipped, 3 failed; exit 1. All failures were C11 hooks requiring the dedicated DB. Both original claim cases and relevant authentication/module-boundary/transport suites passed. Targeted ESLint passed. Initial Prisma proxy mock failures were corrected before this final run.
- git diff --check: Passed. Initial EOF blank-line failure was corrected.
- node [local path omitted] Passed: input and toolchain stability, both claim cases, R54 success, and fingerprint checks.

## Findings

- 報告（未検証）: Explicitly removed coverage: "expired HELD Lease admits only the latest authenticated WAITING safe-stop and releases that Lease" and "safe-stop ingress retains the Host receipt and saves it after direct or Safety Queue Lease release". These cases were deleted, not passed.
- 報告（未検証）: Removed the missing Recovery import and unused SAFE_STOP_INITIAL/SAFE_STOP_REPLAY diagnostic variants. All eight retained Integration registrations/assertions and shared fixture behavior remain byte-equivalent, apart from deletion-related whitespace cleanup.
- 報告（未検証）: The local fixture uses real PrismaClient delegates with four test-local read mocks and actual createRunnerAuthentication.verifyRequest. Credential/HMAC material is generated in memory. Original Principal field values and both tests' payload, schemaVersion, digest and rejection assertions are preserved. R54 forged-principal tests are unchanged.
- 報告（未検証）: Test-name and discovery consumers required no additional edits. Production Source, configuration, foreign changes and old work copies were preserved.
- 報告（未検証）: All 16 original Integration roots remained collected. The 53 skips and three C11 prerequisite failures provide no evidence of actual DB execution.
- 報告（未検証）: Final file SHA256: Integration=d03ffcadae2723ca93199eb02b823609225845b1f86d6aa6bce1e3bab9252fc9; Unit=f8d0c8aa5e8694dee66f35021f38fc2ad44684f24c5f2305ec5f3a4a2ff2faa9.
- 報告（未検証）: SHA256 fingerprints: Source manifest=eeff72897b0c60342b776674a1a4e6c9fa9660e575909bb954c9250a7bac3cf7; configuration=61f11db83f1b21a31be237d835718b9a39b68a170c9d0b9f64b3e92b68898072; compiler=569177652966bd528c319171c7dd22860dbf72bde116cbc4f644f1d02bb12e39; Jiti=957d9ddc32351ac8379f4473d2c60094ea5dcdd4d05dabfdaa6ce561a4f27cd1.
- 報告（未検証）: SHA256 fingerprints: rewritten output=379287fa9dd501e62bb61ad9a4d4b1e3bb367246570b562a8825f5e5559d4e8c; test output=c2f549147e9de24312e3dd43c56503c3c7fe3352d376743e74a8922072d23c62; result=920f5fbdbd12095b21e40c7049996e7f310e96fc2178c2708a9bc3d26287084d. Detailed evidence retained in temporary directory cp-stale-recovery-3b7d1caf.

## Follow-up

- Root: complete the separately authorized actual DB/auth/concurrency gates, including C11 with its dedicated test DB.
