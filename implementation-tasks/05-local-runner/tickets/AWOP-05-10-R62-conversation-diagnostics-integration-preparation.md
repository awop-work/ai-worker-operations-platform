# AWOP-05-10-R62: Prepare diagnostic Runner integration

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：557db1b51e6ab8f74e0c178a972464fa72b4502a
- 優先度：P1
- 見積もり：2人日
- 対応要件：requirements/05-local-runner.md §8、requirements/03-request-contract.md §5
- 依存：AWOP-05-10-R61（DONE）、AWOP-05-10-R58（DONE）

## 目的

Prepare a concrete, reviewable diagnostic Runner build for applying the approved local diagnosis to this Mac. Preserve the ordinary/released 0.1.27 R58 uninstall and task-watch changes plus accepted R56-CHAT composition. Do not replace this union with the older Group checkout. R61 is implemented and accepted, but the installed Runner has not been updated or enabled, and the intermittent failure remains unresolved.

## Write Scope

- `dist/conversation-diagnostics-integration/`: isolated ordinary-source staging, incremental patch, typed helpers, synthetic fixture state, compiled output, locally generated unsigned signing/package inputs and sanitized handoff/checksums.

Read-only inputs: current ordinary sibling awop-runner, retained R58 release/integration inputs, current Group source and acceptance-artifacts/AWOP-05-10-R61/attempt-01. Do not modify Group tracked files, ordinary checkout, installed app/service, user state, registrations, credentials, journal, public downloads or release metadata. Preserve all previous ignored investigation artifacts. No commit, push, install, restart, real AI CLI invocation, chat replay/post, Apple submission, Keychain/credential access or external transmission. No package downloads or dependencies updates.

## 対象

- Verify retained R61 SHA256SUMS and actual source snapshots. Review the baseline-relative patch against current ordinary 0.1.27 source, identifying only R61 incremental hunks and new module. Record which pre-existing R56-CHAT/R58/task-watch files are preserved by hash. Apply the minimal delta to an isolated copy of ordinary source, using symlink-preserving copying where applicable.
- Compile and run scoped diagnostics/installed composition/conversation safety tests and typecheck on that merged staging. The current ordinary installed-supervisor layout may differ from Group; adapt only the R61 delta to preserve ordinary accepted semantics. If substantive changes are needed, report evidence and exact delta rather than overwrite source or assume Group is authoritative.
- Prepare local unsigned official packaging/signing input for the next diagnostic version (0.1.28 in staging only), preserving existing native app and runtime dependencies. Use the repository's official packaging/release tooling; do not add release scripts to product Source. Do not submit or sign with a credential. If unsigned package generation has a mandatory external prerequisite, continue merged staging/verification and state it concretely without weakening packaging verification.
- Retain a typed Coordinator application helper or precise tested procedure for the merged ordinary-source reflection and signed local installation using the existing lifecycle, including private local diagnostic switch and safe rollback. No application now. Keep registration, credentials, journal and repository bindings intact, and do not trigger new/replayed AI messages as a verification technique.
- Return the exact prepared artifacts, private local changes that would be necessary to activate observation, and any external signing/notarization resource/data requirements separately so Coordinator can request only needed approval after the inputs are reviewable.

## 受け入れ条件

- [x] Reviewed merged source uses the exact R61 delta plus current ordinary 0.1.27 fixes. Version metadata changes are staging-only and identified; R58 uninstall/task-watch/R56-CHAT authorization/workspace behavior preserved.
- [x] Merged staging passes typecheck and relevant local diagnostic/installed composition/conversation safety tests with no required skipped cases; smoke demonstrates actual merged composition with private temporary state and synthetic process doubles.
- [x] Concrete unsigned release/signing inputs or a precisely justified packaging limitation are retained, with local verification, symlink correctness and checksums; no claim of signature/notarization/install/incident repair.
- [x] Application/enablement/rollback handoff uses existing supported lifecycle and leaves actual user settings/data untouched in this attempt. No raw text/logs/identity/secret in sanitized evidence.
- [x] Persistent handoff manifest/checksums are provided for Coordinator to copy to acceptance-artifacts/AWOP-05-10-R62/ before acceptance. Retain inputs until activation and diagnosis consumers finish.

## 検証

Use installed-production composition with local process doubles and temporary private state. Test opt-in/off, write/privacy boundary, exception isolation and duplicate journal suppression on merged source. Preserve previous accepted runtime regression evidence; rerun tests invalidated by merging. Do not run destructive build commands in the original Group dist. Final signing/installation gates are not substitutes for these tests and remain unperformed here.

## READY gates

R61 collected/accepted with 47 scoped tests and validated private sink; R58 released union retained; user approved actual-runtime diagnosis. Existing Branch/Base and IDLE worker confirmed. This staging-only scope is non-overlapping with tracked product changes. This authorizes local preparation/verification, not external submission/publication or actual installed application mutation.

## Coordinator attempt-01 review / corrected integration source

Partial report inspected and collected. Verified all 1180 checksum-listed artifacts plus relative symlink target, persisted under acceptance-artifacts/AWOP-05-10-R62/attempt-01. The reported missing ordinary TypeScript source is NOT an external blocker: Coordinator verified all six referenced task-watch/bridge/default/interaction TypeScript files in the actual ordinary repository. The prepared source metadata was 0.1.26, which identifies the older execution checkout, not the requested ordinary integration base. The retained package is review evidence only and must not be installed as the ordinary union.

Resolve the real ordinary repository from the SPECIFICATION root's parent, then awop-runner (do NOT resolve ../awop-runner from your Group execution cwd). The specification root is the repository containing this formal Ticket; its sibling awop-runner is the read-only ordinary source input. Coordinator has just verified runner-task-command-defaults.ts, runner-task-interaction.ts, runner-task-read-defaults.ts, runner-task-watch.ts, runner-task-watch-cli.ts and runner-cli-bridge.ts exist there. Read current tracked and untracked source; do not reset or overwrite it.

Current state has advanced since original planning: actual ordinary package metadata, local control-plane runner-release metadata and installed current release manifest all report 0.1.28. Ordinary diagnostic module is absent. Therefore use diagnostic staging version 0.1.29, and prepare update from actual current 0.1.28 (retain earlier R58 behavior but do not assume its 0.1.27 snapshot is the current integration base). This is a staging-only version correction to avoid replacing an existing released version with different contents. Do not change actual ordinary files, publication metadata, installed current or user state.

Recreate isolated source from that actual ordinary input, apply only the approved R61 incremental diagnostic delta, retain latest ordinary task-watch/uninstall/CLI/binding/authorization/workspace behavior, and compile the task-watch modules from TypeScript. Do not ship a compiled-only overlay in place of available source. Record exact current input hashes/version and any merge conflict resolved in staging; keep original attempt-01 artifacts/preserved inputs untouched where retained by Coordinator. Review tests appropriate to the actual union, including task-watch and uninstall/diagnostic composition, and verify the versioned official unsigned distribution. No need to fabricate a DMG when hdiutil cannot run; retained official verified distribution/recovery ZIP is a valid unsigned preparation artifact, with the limitation explicit.

Installation handoff must be concrete for 0.1.28 -> 0.1.29. Locate the existing supported lifecycle/application entry point and its actual migrator mechanism. If a version-specific migrator is not supplied and schema is unchanged, prepare a typed staging-only helper with an exact old/new version guard and demonstrated state-preserving migration on synthetic private state. Never infer destructive state conversion or apply to real state. Do not turn generic lifecycle's migrator interface into an unexplained prerequisite or assume an external migrator must already exist. If the supported production entry point cannot be used without product changes beyond this preparation Scope, return the precise gap, source evidence and minimal proposed follow-up.

Final signing/Apple submission/activation remain unperformed; no new external send is permitted. Retry gates: partial collected, worker-1 IDLE, dependencies DONE, isolated staging-only scope unchanged. Return reviewed exact-source merged artifacts, validation and application plan.

## Coordinator attempt-02 review / real local verification failure

Partial inspected, checksum-listed artifacts retained under acceptance-artifacts/AWOP-05-10-R62/attempt-02, then collected. Coordinator reran the compiled installed composition, task-watch and C3 conversation tests with local Unix socket access allowed, using isolated test state/process doubles, no real AI. Result: 12 total, 11 passed, 1 failed, no skips. All task-watch socket cases passed. The remaining failure is REAL, not EPERM: installed default composition routes either selected local CLI through C0 returned SAFE_STOPPED where SUCCEEDED was expected (compiled C11 test line 199). Do not attribute it to sandbox or accept without diagnosing.

Continue within staging: reproduce with local doubles, observe caught internal code/stage privately, compare the ordinary final-payload safety checks and fixture shape/context, and determine fixture defect versus actual R61 integration regression. Fix only staged R61 integration or safe synthetic fixture as evidence requires; keep safety checks. Read actual compiled test/source around failure. Do not modify ordinary/installed/group tracked source. Update runtime union and packaging if implementation changes; preserve old retained artifacts. Provide actual selected test results, not sandbox explanations.

The activation/state-migrator.test.mjs is handwritten JavaScript source. Convert to TypeScript and include in helper typecheck; compiled .js output is allowed. Resolve/update the existing uninstall lifecycle fixture expectation against current approved self-revocation rules in staging, or explicitly identify the unrelated existing defect with its evidence; do not weaken actual unregister-before-delete behavior.

Concrete activation helper needs to pass the guarded migrator through existing createRunnerInstallationComposition().update() using production-supported composition and synthetic lifecycle ports. Complete a typed staging-only application dry-run/plan for signed 0.1.28->0.1.29; do not treat lack of pre-existing caller as an external blocker. If new product entry is truly required, return the smallest exact follow-up instead of claiming activation complete. No signing/install/restart/AI/network submission.

Retry gates: partial collected, worker-1 IDLE, dependencies DONE, staging-only scope isolated. New interactive chat work is separate Control Plane scope, and must not be mixed into the diagnostic candidate.

## Coordinator attempt-03 review / preparation completion scope

Partial inspected and collected. Reviewed corrected production Binding Store consent fixture and typed state-migrator/update helper. Correct current handoff checksum manifest is SHA256SUMS.attempt-03 (the unsuffixed SHA256SUMS is the preserved attempt-02 list). Verified the nine current listed artifacts, typed helper/test/config, all nested packaged-file hashes and recovery ZIP. Persisted actual ordinary-source code/tests/native/packaging, signing input distribution/ZIP and activation helpers under acceptance-artifacts/AWOP-05-10-R62/attempt-03. Source/package bytes preserve the accepted attempt-02 candidate; fixture and helper changes are staged only. Relevant 28 tests passed without skips (14 C3 unit, 6 diagnostics, 1 installed authorization, 5 C3 integration, 2 C11 integration); separate typed synthetic update test passed.

Signing, notarization, install, actual-user opt-in and incident observation are explicitly OUTSIDE this preparation Ticket and must not keep its report partial once its preparation AC are fulfilled. No new product work or repeated successful tests are requested. Finalize the scope-limited preparation report as completed if the current reviewed checks cover all AC, with remaining later external/application gates clearly distinguished. Ensure the handoff has an unambiguous current checksum manifest name and points to actual persisted candidate version 0.1.29. Retain earlier evidence; do not re-sign or send anything.

Document the unrelated old uninstall fixture failure from attempt-02 and its mismatch with current unregister-before-delete contract explicitly as a pre-existing limitation; do not silently suppress it or change current safety behavior. Current uninstall-specific 32 tests passed and signed-fixture release verification remains a later gate. If any actual preparation AC is still unmet, identify that exact item rather than merely listing out-of-scope signing/installation. Worker-1 IDLE, partial collected; dependencies and isolated staging Scope unchanged.

## Coordinator final preparation acceptance

Attempt-04 reviewed and collected. Verified updated nine-file checksum manifest and retained compiled activation helper alongside actual source and unsigned input. Accepted corrected 0.1.28 to 0.1.29 staging base, fixture consent fix, 28 scoped tests and typed lifecycle state-preservation test. External signing/application remain separate operations. User subsequently authorized Apple signing/notarization and local application; official signing completed and require-signed distribution verification passed. Current Mac installation and active server registration were found absent; user explicitly authorized a new local installation. No incident-repair claim or additional AI diagnostic send.

## Authorized local application outcome

User explicitly authorized new installation after read-only verification found the previous app, service, local state and active server registration absent. Apple signing/notarization succeeded; official require-signed distribution verification passed outside sandbox. Signed distribution and DMG retained under acceptance-artifacts/AWOP-05-10-R62/signed. Installed 0.1.29 through installRunnerDistribution with AFTER_REGISTRATION; installed Applications copy without overwriting existing app; created fresh private state directory and exact diagnostic opt-in (0700 directory, 0600 file). Registration and repository configuration must be re-established by the user; no credentials or previous state were fabricated. No AI invocation, replay or public distribution.
