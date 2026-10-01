# Release Demo rehearsal record

Use this sheet to coordinate and review the three consecutive Demo runs required by [Release Readiness](../../requirements/11-release-plan.md#195-feature-freezeとrelease-readiness). It records run identifiers and links to existing evidence; the AC Test Registry and its Release Candidate report remain the source of detailed test results. Do not copy artifacts, logs, credentials, or raw output here.

## Before the series

1. Confirm the approved, disposable Demo Project, operator, environment, and cleanup owner. Follow [AWOP-11-02](../../implementation-tasks/11-release-plan/tickets/AWOP-11-02-demo-reset.md) and its approved reset procedure for every run. Never reset production or an unapproved Project.
2. Confirm the immutable Release Candidate and build identity, including the Demo Repository source commit, from the release record. All three runs must use that same candidate and build. A candidate or build change starts a new series at run 1.
3. Confirm the AC-02 execution contract in the [Test Case Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry), `TC-12-01-AC-02-01`, and the matching Release Candidate report when available. Use the authorized evidence location. Record only repository-relative paths or stable record IDs.
4. Leave the series unaccepted until all three runs have passed in order, each reset and cleanup succeeded, each run references complete existing evidence, and every run uses the same candidate/build. A planned procedure or local fixture result is not a successful product Demo.

## Run procedure

For each run, in order:

1. Recreate the approved Project's initial state using AWOP-11-02. Record the reset result and the reset evidence reference before starting the Request. If reset fails or its evidence is missing, mark this run `ERROR`; the consecutive-success count is 0.
2. Record the UTC start time, then submit the same approved Demo scenario as a new Request. Follow the normal product workflow: answer Supervisor questions, approve the Task Contract, execute assigned Tasks, pass Verifier and Evaluator, confirm integration to the Remote base branch with Integration Evidence, and confirm the Control Server marks the Task `DONE` and updates the Baseline Map.
3. Record the Request and all resulting Task IDs, integrated Commit, resulting Map Version, outcome, and references to the existing Request/Task, Remote integration, DONE/Map, reset, and cleanup evidence. Evidence must let a reviewer trace the Request through DONE and verify the Commit and Map Version. Use sanitized structured evidence; do not attach secrets, credentials, connection URLs, raw logs, or absolute paths.
4. Complete the agreed cleanup and record its result and existing evidence reference. Do not count a run as successful until cleanup is confirmed.
5. Set the run to `PASS` only when the entire scenario and cleanup succeeded and all evidence references resolve. Otherwise set `FAIL` for an observed failed criterion, `ERROR` for an interrupted or indeterminate run, or `NOT_RUN` if it did not start. Link the outcome to the AC-02 Registry entry and Release Candidate report; do not change their result or duplicate their evidence from this sheet.

## Consecutive count rule

- Start at 0. A fully evidenced `PASS` on the fixed candidate/build advances the count by one, up to 3.
- Any `FAIL`, `ERROR`, failed reset or cleanup, missing/unresolvable evidence, or candidate/build mismatch resets the count to 0. The unsuccessful or mismatched run never counts. Record the reason, then restart at run 1 after correcting the cause and confirming the candidate/build for the new series.
- Do not skip a failed or incomplete run and join successes from either side of it. Do not carry successes across a candidate/build change.
- The series passes only when runs 1, 2, and 3 are consecutive `PASS` results on the same candidate/build, with complete evidence and successful cleanup for each. The Release Candidate report must also show the matching AC-02 result and evidence. Otherwise keep Release Readiness unaccepted.

## Current source gate (2026-10-01)

The following read-only source check is a prerequisite to starting the series. It is not a Demo run or a Release Candidate acceptance:

- The fixed Demo Source remains `awop-work/awop-demo` at commit `504a6944aec65b5cf4e03c5cf47ed052c132bc58`. The reset instructions are in [Demo Project reset](./demo-project-reset.md).
- The reset instructions name `npm run demo:project:create`, but Control Plane `main` (`0f4a38c`) has no matching script or implementation in `package.json` or `src/`. Its `npm run dev` entry runs only `next dev`; it does not start a Runner or provide the documented reset command. Do not infer or substitute a command. Verify that the selected Release Candidate contains the already accepted entry described below before creating a Project.
- Runner `main` (`06a67e7`; `src/runtime/main.ts`) returns `taskReceipt: DISABLED` with `production-wire-unavailable` when `runRunnerMain()` is called without an injected production host. The installed `service` path (`src/runtime/remote-cancel-production-host.ts`) has Task transport and local Repository Binding code, but a normal service start does not provide the required Task OS boundary. The VM Task boundary (`src/security/vm-task-os-boundary.ts`) is exposed through strict test-only activation and is not a production capability. Do not count VM fixture results or an `active` service as general Task receipt.
- Initial-analysis Provider permission and Repository Binding interfaces exist, but the source check does not establish an approved Provider egress path or an available Runner bound to this Demo Repository. Confirm both on the fixed Release Candidate before attempting initial analysis.

Control Plane's accepted PR #119 merge `e672b13c` already provides the isolated Demo Project creation command, and `develop` retains it. Select a Release Candidate containing that accepted entry and verify its dedicated DB preconditions; do not create duplicate implementation merely because ordinary `main` lacks it. The user selected Codex CLI for this Demo. Its ordinary Runner connection is owned by [AWOP-09-21-C11](../../implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-21-C11-runner-claude-code.md), with C3 and C10 as prerequisites. Those separately assigned Tickets must supply the required Task receipt, CLI connection, and repository/context restrictions before the live series can run. Keep general Task receipt disabled until the required Resource, Credential, egress, and OS-boundary release gates are evidenced. [AWOP-05-11](../../implementation-tasks/05-local-runner/tickets/AWOP-05-11-production-task-transport.md) records that its accepted scope is test-only transport and the ordinary Runner remains disabled while those gates are incomplete. No source change, Runner launch, or Demo execution was made during this check.

## Series identification

| Field | Value |
| --- | --- |
| Release Candidate ID | `-` |
| Build identity / version | `-` |
| Demo Repository source commit | `504a6944aec65b5cf4e03c5cf47ed052c132bc58` |
| Approved environment and Project record | `-` |
| AC-02 Registry entry | `TC-12-01-AC-02-01` |
| Release Candidate report reference | `-` |
| Current consecutive count (0–3) | `0` |

## Run results

Create one row per attempt in order. Use `PASS`, `FAIL`, `ERROR`, or `NOT_RUN` for the outcome. For a restarted series, retain prior rows and add the new attempts; do not rewrite a failed result as a pass.

| Attempt | RC / build matches series | Started at (UTC) | Reset result / evidence ref | Request ID | Task ID(s) | Integrated Commit | Map Version after DONE | Outcome / reason | Run and cleanup evidence refs | Consecutive count after run |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `-` | `-` | `-` | `-` | `-` | `-` | `-` | `NOT_RUN` | `-` | 0 |
| 2 | `-` | `-` | `-` | `-` | `-` | `-` | `-` | `NOT_RUN` | `-` | 0 |
| 3 | `-` | `-` | `-` | `-` | `-` | `-` | `-` | `NOT_RUN` | `-` | 0 |

Keep each evidence reference pointed at its existing source record. When the evidence/report system assigns different records per run, list those references in the row; this sheet is an index, not another evidence store.

## Preparation evidence (2026-10-01)

[AWOP-11-03](../../implementation-tasks/11-release-plan/tickets/AWOP-11-03-release-runbooks.md) records two successful invocations of the accepted Demo creation CLI on an isolated local PostgreSQL database with a synthetic Owner. Both created distinct DEMO Projects with Admin Membership, Map v0 and all three automation settings enabled. This confirms local initialization preparation only. It does not establish the Staging candidate, normal Runner availability, initial analysis or a Request-to-DONE run. The consecutive Demo count remains 0, and the three run rows remain `NOT_RUN`.
