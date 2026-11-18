# decision-fix-cp-claim-replay-guards-remaining 実行Summary

- Task: decision-fix-cp-claim-replay-guards-remaining
- Worker: slot-1
- Attempt: 233df777-25de-4229-9b1b-ab515093f599
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-27T14:56:13.150Z

## 実行結果

Replay validation now separates version presence and validity from Lease expiry, and separates command identity, payload and version decisions while preserving lazy evaluation order. Added individual stale replay cases for Task assignee, Claim status and Claim assignee.

## 変更Path

- src/control-server/task-assignment/claim-reservation/claim-reservation-replay.ts
- tests/unit/web-self-task-receipt.test.ts

## 検証

- ./node_modules/.bin/tsc -p tsconfig.replay-semantic.json: Passed in isolated scratch against the current source snapshot and compiled current Protocol.
- npm run build:import-alias-tool && npm run rewrite:imports -- --root-dir . --out-dir dist/replay-semantic && JITI_TSCONFIG_PATHS=false node --import ./node_modules/jiti/lib/jiti-register.mjs --test dist/replay-semantic/tests/unit/web-self-task-receipt.test.js dist/replay-semantic/tests/unit/awop-06-02-claim-reservation-transaction.test.js dist/replay-semantic/tests/unit/awop-06-03-claim-reservation-faults.test.js: Passed: 27 tests, 0 failed, 0 skipped. An initial run before the required alias rewrite failed to load all three suites; the corrected run passed.
- ./node_modules/.bin/eslint src/control-server/task-assignment/web-self-task-receipt.ts src/control-server/task-assignment/claim-reservation/claim-reservation-replay.ts tests/unit/web-self-task-receipt.test.ts tests/unit/awop-06-02-claim-reservation-transaction.test.ts tests/unit/awop-06-03-claim-reservation-faults.test.ts: Passed in isolated scratch.
- git diff --check: Passed.
- diff -qr src [local path omitted] && diff -qr tests [local path omitted] Passed: the tested source and test trees match the current workspace snapshot. Current Protocol sources matched the dependency snapshot, and a fresh isolated Protocol compile matched its compiled output.

## Findings

- 報告（未検証）: SHA-256 web-self-task-receipt.ts: f6abd94770ea36d8717160058606356ccc72af0a2c3c7705b9cb8809cf4fc9b4
- 報告（未検証）: SHA-256 claim-reservation-replay.ts: 584ec0e9a4d73ecc75b63a9d90d1d4325dc57f28b811855249d3c679a04227c2
- 報告（未検証）: SHA-256 web-self-task-receipt.test.ts: 3f9d294b950bd9860ab875a61fea87c08f43170c27bcf8ee1a42b424791dd051
- 報告（未検証）: SHA-256 awop-06-02-claim-reservation-transaction.test.ts: bc5da4861bb4ea2258e68a675ec582b0c9a43b309923c54b795143f6605b2a17
- 報告（未検証）: SHA-256 awop-06-03-claim-reservation-faults.test.ts: 248ca97e27c26f14527e6b8dc8e6c07ee637ec46a916c2c8f645a8a50b8e19e7
- 報告（未検証）: Review 1f1ed7ea finding 4 identified missing individual Web replay cases; the existing stale-state test now covers all three identified paths.
- 報告（未検証）: The replay file was reviewed as a whole; the localized decisions remain together because they share the same replay boundary. No file split or removal of obsolete code was needed.

## Follow-up

- Coordinator: complete the dedicated real-DB replay and Claim/Lease/Reservation concurrency checks and final browser validation.
