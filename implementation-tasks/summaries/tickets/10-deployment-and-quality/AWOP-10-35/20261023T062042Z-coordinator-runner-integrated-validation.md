# AWOP-10-35 Runner integrated validation

- Task: AWOP-10-35
- Outcome: C1/C5/C6 current runtime snapshot passed local integrated validation; C16 collection/metadata work remains
- Repository: runner
- Node: v24.22.1
- npm: 11.19.1

## Current inputs

C1 removes duplicate compiler work and preserves dependency cache/isolation. C5 groups issued VM capabilities, private registry, process observations and stop evidence under one owner. C6 centralizes identical dynamic safe-stop result classification while preserving operation/effect/journal ordering. Corresponding independent reviews and targeted checks remain child evidence.

Source fingerprint `b3360f6ddb43c9fb8cc4b284cd867ce87b7cc1abaf3b8b170a949c0a451e0180` includes408tracked inputs plus installed-vm-task-boundary. Root recomputed it after execution and matched. Installed402dependency inputs match prior verified fingerprint `dd1156512a79608c55ee7fc1e009437c59b829755ae253af4c66ca96960407a1`. No install occurred.

## Actual validation

| Check | Result |
| --- | --- |
| Strict test compile | Passed |
| Existing Unit collection | 947tests,946pass,0fail,1existing signed-disposable-app fixture skip |
| Git notification reconcile | 1pass,0fail/skip,existing TAP guard |
| Entire declared Integration collection | 243pass,0fail/skip,existing CI guard |
| Production TypeScript/macOS Native build | Passed |
| Actual unsigned distribution bundle | Passed |
| Distribution directory verification | Passed |
| Actual unsigned DMG/checksum companion | Passed |

Used owned source/output and existing dependencies read-only. CI command bodies/guards retained. Elapsed times under concurrent work are diagnostic observations, not controlled speed/CPU comparisons. Successful unchanged-snapshot Integration/Native are not repeated without cause.

## Boundaries and remaining work

The [whole-file lifecycle investigation](../../../2026-10/22/20261022T152834Z-lifecycle-refactor-design-20261022-slot-1-attempt-01.md) traced connect, reconcile, IDLE/RESUMED gate, pending replay, availability, loops/adapter and timer clear/abort/settle/disposal. Consent/current Session, availability and reconciliation are distinct decisions. Main remains unchanged; retaining these owners avoids a duplicate state machine. Plan alignment is now explicit in parent/C5/C6, while that review's execution limits remain separate from the actual checks above.

Finalizer/Transport19tests have successful C6 evidence but normal CI omitted their directories. [C16](../../../../10-deployment-and-quality/tickets/AWOP-10-35-C16-runner-finalizer-test-collection.md) connects them to normal Unit collection. Release currently has typecheck/build/distribution/signing gates and no Unit step; it remains unchanged. Shipped package metadata changes, so C16 requires new Unit collection and unsigned rebundle/verification.

Hosted dependency/cache performance, signed/notarized production release and real Guest remain unverified. No commit/push/publication/signing/deploy occurred. Existing default CLI Finalizer wiring and UNKNOWN journal recovery candidates remain separate behavior investigations in the parent; no fixes or new requirements inferred.
