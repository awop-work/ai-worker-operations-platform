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

## Current source gate (2026-10-03)

This read-only check uses the adopted Runtime snapshots listed in the current Release Candidate record and the source commits assigned for this check. It does not establish that those exact commits are deployed, signed, or available in the live environment, and it is not a Demo run or Release Readiness acceptance.

| Area | Adopted source | Entry and current limit |
| --- | --- | --- |
| Control Plane | `a3de1ca8d973bf37ca54a3c6a5c32651644e0b9d` | `package.json` exposes `npm run demo:project:create`; it builds `scripts/demo/create-demo-project.ts`. This operator command accepts only loopback `awop_demo` or `awop_test` and creates a new DEMO Project, Admin Membership, Map Version 0, and all three automation settings ON. It is a local isolated-DB setup command, not a way to reset or write the Staging database. |
| Web | `ba687ac34183f3ae50e49812d87b310f250660bc` | Project creation and Settings expose the product UI/API for Project creation, Repository URL and base-branch registration, automation settings, and the two-step Project deletion flow. Project deletion requires an Admin, exact current Project name, and an idle Project; it irreversibly removes AWOP-owned Project data/files. It leaves the GitHub Repository, Remote Branches/PRs, and user Local Worktrees intact. |
| Runner | `76a2b60a1378b9c225dc18ad8c7cf145401ac126` | The installed service reads the Owner's local CLI selection (`CODEX` or `CLAUDE_CODE`) and composes Task/conversation adapters. [AWOP-09-21-C11](../../implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-21-C11-runner-claude-code.md) is `DONE` for production composition and Local-stub boundaries. The no-argument `runRunnerMain()` path reports `DISABLED` / `RELEASE_BLOCKER`; the installed `service` path is a separate production composition. Its default configuration does not supply a production Task OS boundary, while the available VM boundary activation is test-only. The remaining production gates are recorded under [AWOP-05-11](../../implementation-tasks/05-local-runner/tickets/AWOP-05-11-production-task-transport.md) and require production OS, Provider egress/Credential, and supported-environment evidence before normal Task execution; test-only VM activation and an `active` Runner do not satisfy this gate. The [R11 Resource subgate](../../implementation-tasks/05-local-runner/tickets/AWOP-05-11-C6-R11-vm-resource-boundary-evidence.md) is `DONE`, but it does not establish the other gates. |
| Protocol | `8b77771b9c94705b1474b14031d312f0714b24e6` | Use the deployed matching protocol contract when checking the selected candidate; no live compatibility check was made here. |

Before run 1, reconcile the actual Candidate manifest with all four source commits above, verify the versioned Runner distribution artifact and its signature/notarization/checksum under the release procedure, and confirm the ordinary installed Runner can receive a normal Task in the approved environment. Do not infer deployment or operational readiness from local source, a source commit, a synthetic test, or a service health state.

For each fresh Project, follow [Demo Project reset](./demo-project-reset.md). Confirm the Project's fixed Demo Repository and base branch, then complete the supported initial-analysis flow with an AVAILABLE Runner whose Control Plane-issued Repository Runner Binding resolves to that exact Project, Repository, and Runner. The Runner Owner must have enabled Codex locally and have the authorized CLI available; C11 completion alone does not prove authenticated Codex execution in the selected Candidate. Check initial Map version/source evidence before submitting the Request. If any binding, Provider/CLI authorization, normal Task receipt, or initial-analysis gate is unavailable, leave the run `NOT_RUN` and count 0.

[AWOP-09-24](../../implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-24-project-member-removal.md) now provides a Project Settings deletion UI, but deletion is irreversible and does not clean up the GitHub Repository, Remote Branches/PRs, or Local Worktrees. Artifact retention/deletion code exists in the Control Plane, but this source review found no confirmed operator-facing Artifact retention/cleanup entry in Web. For each run, identify owned Remote resources and any Artifact cleanup route from the selected Candidate before use; get approval for named external targets and deletion effects, and keep unresolved resources with an identified owner rather than guessing a cleanup operation. No source change, Runner launch, external connection, Project creation/deletion, or Demo execution was performed during this check.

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

[AWOP-11-03](../../implementation-tasks/11-release-plan/tickets/AWOP-11-03-release-runbooks.md) records two successful invocations of the accepted Demo creation CLI on an isolated local PostgreSQL database with a synthetic Owner. Both created distinct DEMO Projects with Admin Membership, Map v0 and all three automation settings enabled. This confirms local initialization preparation only. It does not establish the selected Candidate deployment, normal Runner availability, initial analysis or a Request-to-DONE run. The consecutive Demo count remains 0, and the three run rows remain `NOT_RUN`.
