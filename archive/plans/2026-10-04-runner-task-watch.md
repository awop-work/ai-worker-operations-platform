# Runner task watch Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement in this session. The user has requested implementation; no commit or external release is authorized by this plan.

**Goal:** Add terminal monitoring and interactive answers without weakening Task, Session, Worker, or execution isolation boundaries.

**Architecture:** The owner-only Runner socket delivers bounded snapshots of validated notifications. A separate short-lived socket submits the exact pending notification answer, so monitoring does not occupy the mutation lock. Existing decision requests stop the Worker and require explicit resume; native Codex request continuation needs an authenticated bidirectional production VM boundary, which the installed runtime currently lacks.

**Tech Stack:** TypeScript, Node.js sockets/readline, existing @awop/protocol validators.

**Spec:** [Runner task watch](../proposals/2026-10-04-runner-task-watch-design.md)

## Global Constraints

- Implementation is normally one Worker per Task; Explore is optional and may comprise separate formal Tasks.
- No automatic Task receipt, Worker spawning, permission approval, or resume on watch.
- Project/Task/Execution/Runner/Session identity must match; stale answers stop before submission.
- No host-unrestricted Codex execution as a fallback for the missing production VM connection.
- Preserve current Runner execution limits and existing source changes. No commit, notarization, download update, or app installation in this implementation pass.

## Review Focus

- A changing Claim or Session must terminate watching before exposing another Task's events.
- A prompt resolved elsewhere must stop accepting terminal input for that request.
- Disconnect, Ctrl+C, stdin EOF and slow readers must release sockets and timers without cancelling the Task or submitting an answer.
- An uncertain answer must retain its operation ID and must not automatically retry.
- Multiple Workers' Provider request IDs must never be treated as globally unique.

### Task 1: Owner-only monitoring

Files: `awop-runner/src/runtime/runner-task-watch.ts`, `runner-cli-bridge.ts`, `remote-cancel-production-host.ts`, `tests/unit/runner-task-watch.test.ts`.

- [x] Write and run failing tests for real-socket updates, mutation while watching, stale/foreign claim rejection, disconnect cleanup, and bounded frames.
- [x] Add strict watch flag parsing, snapshot projection and parsing, and live-session checks in the installed host.
- [x] Deliver snapshots on the existing owner-only socket without taking the mutation lock; monitor current bound Execution only.
- [x] Run focused tests and typecheck.

### Task 2: Interactive answers and durable resolution

Files: `awop-runner/src/runtime/runner-task-interaction.ts`, `runner-task-watch-cli.ts`, `runner-task-command-defaults.ts`, `cli-task-coordinator.ts`, `cli-task-coordinator-state.ts`, `main.ts`, and focused Unit Tests.

- [x] Write and run failing tests for numbered answers, invalid input, EOF, externally resolved/stale prompts, accepted-answer persistence and mutation response loss.
- [x] Show a pending decision and accept one numbered choice; bind the resulting command to the displayed notification ID and a fresh operation ID.
- [x] Persist accepted notification answers without clearing the execution waiting gate; watching must state that explicit resume is still required.
- [x] Connect both watch and standalone task answer to the terminal interaction. Ctrl+C ends monitoring only.
- [x] Run focused tests and typecheck.

### Task 3: CLI and Web help

Files: `awop-runner/src/runtime/runner-local-control.ts`, `runner-task-read-defaults.ts`, `cli.ts`, `awop-web/src/app/help/runner-commands.ts`, help tests.

- [x] Remove task read from the public CLI while preserving the Protocol read operation.
- [x] Document watch, interactive answer, noninteractive --choice, and the current stop/explicit-resume behavior accurately.
- [x] Run affected tests, typechecks/build and diff checks.

### Task 4: Codex continuation and multiple Workers

- [ ] Connect native App Server request/response to a production isolated Task runtime, including Provider communication and authenticated Worker-run provenance.
- [ ] Exercise real Codex progress, selected permission/input answers and exact Worker routing through that runtime.
- [ ] Validate zero/one/multiple Explore Workers and stale/restarted Worker requests; formal separate Task scope must remain intact.

Current blocker for Task 4: the default installed Task composition has no production OS boundary. Its VM implementation runs a fixed synthetic test command, has no network device, and only forwards Worker events in one direction. Journal notifications contain no Worker kind or Worker-run identity. Do not claim Task 4 works based on notification fixture tests. Resolve this production runtime integration before satisfying the full design's acceptance criteria. The later authorized notification-monitoring release below does not satisfy Task 4.

## Execution record

- User approved implementation on 2026-10-04. Preserve the existing workspace because it contains the prior CLI changes needed by this feature.
- The full design remains the target. Tasks 1–3 provide a usable notification-monitoring implementation; Task 4 is an explicit integration gap, not a completed fallback.
- Ruling: retain the installed runtime's stop/explicit-resume behavior instead of running Codex outside the VM. Reason: no production isolated Codex boundary is currently wired. Cost: direct Codex progress, native approvals/free-text questions, and multiple Worker routing remain unavailable; the full acceptance conditions are not met.
- Validation: 42 focused Runner tests passed, including actual owner-only IPC monitoring and numbered decision submission, existing Coordinator/HTTP answer tests, and trusted Worker-event boundary tests. Runner typecheck, TypeScript/native build, and warning-free built CLI help passed. Web help typecheck and targeted ESLint passed; no browser visual verification, real model execution, notarization, distribution update, or installation was performed.
- Review: an independent read-only reviewer found a transient waiting-before-notification race and unbounded serialized history. Both were reproduced as failing regression tests and fixed. Snapshots preserve the current pending request and limit history to 240 KiB; unresolved transient state remains WAITING. No remaining Minor findings were reported.
- The installed app and prepared 0.1.24 distribution remain unchanged. Source-only functionality must not be presented as available in that existing app.

## Authorized local release: Runner 0.1.25

- User subsequently requested a usable installed app and explicitly authorized signing, Apple notarization and local update of 0.1.25. This supersedes the implementation-only distribution restriction above for this local release.
- Apple notarization, signed distribution verification and signed DMG verification passed. Local AWOP download metadata and DMG, Applications app and installed runtime were updated to 0.1.25; registration and AI settings were preserved. Web help now documents 0.1.25 availability.
- Real startup exposed an existing credential-operation mismatch: transport protected CLI availability reports as `CLI_AVAILABILITY_REPORT`, but Credential Lifecycle did not recognize that operation. Added it to the supported operation contract and validation set. Regression tests reproduced rejection before the fix and verify both authorization with current credentials and denial after revocation.
- Verification after the repair: 86 credential/transport/watch/interaction tests and 25 CLI/install/DMG tests passed; Runner build, Web typecheck, targeted Web ESLint and diff checks passed. Rebuilt 0.1.25 was signed, notarized and verified again before local replacement.
- Installed CLI reports `service=running`, `connected=true`, `provider=CODEX`, `conversationAvailable=true`. Authenticated task list against the existing local project succeeded with zero assigned tasks. Downloaded DMG checksum matches local API release metadata. No task was received, executed or answered for this deployment check.
- No live pending task was available for an end-to-end watch/answer check. Interactive notifications were verified through real owner-only IPC tests. Native Codex streaming/permission continuation and Explore multi-Worker routing remain unimplemented; explicit resume after a stopped decision remains required.
- No commit, push or external publication was performed.
