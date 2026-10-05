# AWOP-05-10-R61: Runner conversation failure diagnostics

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：557db1b51e6ab8f74e0c178a972464fa72b4502a
- 優先度：P1
- 見積もり：2人日
- 対応要件：requirements/05-local-runner.md §8、requirements/03-request-contract.md §5
- 依存：AWOP-05-10-R60（DONE）、AWOP-05-10-R56-CHAT（DONE）、AWOP-05-10-R58（DONE）

## 目的

Implement the approved local-only diagnostic so the next failure in the actual installed conversation runtime can identify the internal code and stage, correlated to the affected operation. The user approved proceeding after the explanation that actual Runner failure-code observation is needed. The reviewed R60 proposal is the design input. This diagnostic does not itself repair the intermittent response failure or justify relaxing safety checks.

## Write Scope

- `src/runtime/cli-adapters/local-cli-adapter.ts`
- `src/runtime/cli-adapters/runner-owner-cli-composition.ts`
- `src/runtime/runner-conversation-production-host.ts`
- `src/runtime/remote-cancel-production-host.ts`
- `src/runtime/conversation-failure-diagnostics.ts` (one small local sink/config module if necessary)
- `tests/unit/conversation-failure-diagnostics.test.ts`
- `tests/unit/installed-conversation-cli-supervisor.test.ts`
- `tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts`
- Existing directly relevant CLI adapter tests under `tests/unit/` and composition/conversation tests under `tests/integration/awop-09-21-c11/` and `tests/integration/awop-09-21-c3-runner-conversation.test.ts`
- `README.md` (local opt-in, private diagnostic location, disable/rollback instructions only)
- `dist/conversation-diagnostics-delivery/` (ignored typed verification/preparation artifacts)

Preserve all existing accepted dirty changes, especially R56-CHAT conversation CLI composition and installed workspace behavior. Package metadata, public protocol, native app, uninstall, task watch, auth, registration, journal schema and UI changes are outside scope. Do not overwrite ordinary checkout or installed runtime. Do not commit, sign, notarize, publish, install, restart any service or Agent Session, post/replay user messages or invoke a real AI CLI. No external transmission is authorized by this Ticket.

## Approved design and inputs

Read `acceptance-artifacts/AWOP-05-10-R60/attempt-03/proposal.md` and verified artifacts as local design inputs. Preserve their checksums and contents. R59 synthetic observer is a reference, not a second product adapter. Review the actual current construction path; avoid duplicate adapters or scanners.

Thread an optional typed failure observer through the existing production composition into the actual adapter catch boundary. Keep per-invocation diagnostic state isolated. Emit only caught internal enum, coarse stage, UTC catch timestamp, opaque operation alias (SHA-256 of validated operationId + NUL + idempotencyKey, first 20 hex characters), and separate existing input/stdout secret/path candidate flags. Byte counts/shape enums may be included only where necessary and safely measured from the same execution input; never call the context provider twice. The observer receives no private text, raw identity, raw output, error message, paths, arguments, environment or credentials.

Use a dedicated Runner-owned private local file, opt-in default off. Choose the smallest documented explicit local enable switch using the existing runtime/state configuration; do not add a UI or settings subsystem. The user has approved the diagnostic approach; no repeated approval is needed for implementation and isolated synthetic validation. Installed application enablement/release remains a later reviewed integration step, so do not enable it in user state here. Limit retention to 64 rows / 7 days and a fixed per-row byte cap, write with private permissions and atomic replacement, serialize concurrent writes to avoid lost rows, and prevent symlink/non-owner file writes using the existing ownership pattern. Reject invalid config/rows safely without leaking values. Diagnostic exceptions/rejections/local write failures must never change the existing conversation Result, cleanup, journal behavior or ability to stop the process. Keep result mapping, all input/output candidate checks, bounds, cancellation and idempotency unchanged. Do not send diagnostics to server, Result, ordinary logs or external services.

## 受け入れ条件

- [x] Actual installed composition threads the optional observer into the actual adapter; opt-in off produces no diagnostic file and no behavior change. Document the exact local enable/disable and rollback mechanism.
- [x] Synthetic failures distinguish the current relevant code/stage branches, independent input/stdout candidate flags and trusted timestamp/opaque operation correlation. Concurrent operations cannot mix observations; no raw text/identity/path/secret/error-message material enters rows.
- [x] Private bounded local persistence handles retention, row size, concurrent writes and permission/ownership checks; observer/local write failures preserve public response and process cleanup. A failed diagnostics write must not cause an unhandled rejection or block the conversation.
- [x] Targeted tests cover diagnostic/privacy/failure-boundary behavior and production composition with local doubles. Existing conversation safety, cleanup, binding/owner and idempotency checks remain passing; typecheck and diff check pass. No real AI CLI, user data mutation or external send.
- [x] Reviewable delta from the existing dirty baseline and typed local smoke/integration preparation are retained with checksums under `dist/conversation-diagnostics-delivery/`; Coordinator persists under `acceptance-artifacts/AWOP-05-10-R61/` before acceptance. Specify what is needed to reflect this into ordinary checkout and the installed 0.1.27 runtime while preserving R58/task-watch differences. Do not claim actual incident root cause, installation, enablement or repair based on synthetic tests.

## 検証

Use meaningful local process doubles and isolated temporary state directories. Test error classification through actual adapter composition, observer exceptions/asynchronous persistence failure, default-off behavior, overlapping operations, retention/size/permission limits and marker absence in serialized diagnostics. Run scoped existing adapter/composition/conversation tests, repository typecheck and diff check. No DB/authorization contract is changed; preserve existing authorization tests. No release/build command that deletes retained ignored artifacts (`npm run build` removes dist); use direct compiler output/preparation that preserves earlier investigations.

## READY gates

Dependencies DONE; R60 exact correlation and proposal accepted. User approval covers the bounded local diagnostic implementation. Existing Group Branch/HEAD confirmed, fixed workers IDLE, no overlapping active attempt. Current dirty changes are accepted prior work to preserve, not a reason to reset. This Ticket owns only the listed incremental delta. Coordinator retains a checksum baseline before dispatch. Local integration/installed runtime application will follow review; no external AI send, Apple submission or public release is inferred from this approval.

## Coordinator final acceptance

Attempt-01 completed report inspected, actual new private sink and baseline-relative delta reviewed, then collected. Initial collection rejected an intended integration-test path because the general scope line did not parse as that exact filename; the existing intended test path was explicitly listed and collection succeeded, without widening behavior scope. Verified all 159 checksum-listed artifacts and persisted them under acceptance-artifacts/AWOP-05-10-R61/attempt-01. Confirmed delivery baseline matches the Coordinator pre-dispatch baseline and source snapshots match the actual current files. R60 input artifacts remain unchanged.

AC1: private config is default-off and the installed factory threads the sink directly into the owner-selected actual adapter, which is passed into the existing installed supervisor. README documents exact enable/disable/rollback. AC2: invocation-local stage/candidate booleans and opaque operation alias/UTC timestamp are emitted only at the catch boundary; no raw text/identity/error/output is passed to the observer. AC3: validated fixed-field rows, private owner checks, no-follow reads/exclusive temporary writes, atomic replacement, serialized in-process queue, 64 rows/7-day pruning on writes/512-byte row limit. Observer throws/rejections/non-settling promises cannot delay completion or stopping. AC4: Worker evidence covers 47 passing scoped tests (45 plus 2 installed composition), zero skips, and 8 affected diagnostic/composition tests after final config guard, typecheck/test compilation/typed smoke/diff check. Foreign-UID rejection is implemented but changing ownership to another OS user was not exercised. Coordinator diff check passed; no repeated full tests needed on same snapshot. AC5: persisted baseline-relative patch/source/typed preparation and precise integration instructions preserve accepted changes.

Implementation accepted. Actual installed runtime has NOT been updated, diagnostics NOT enabled, and incident cause/repair NOT established. Next integration must preserve ordinary 0.1.27 R58/task-watch source and signed application boundaries; no external AI send, Apple submission, installation, restart, commit or PR was performed by this Ticket.
