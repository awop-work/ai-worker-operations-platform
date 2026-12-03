# parity-http-browser-project 実行Summary

- Task: parity-http-browser-project
- Worker: slot-2
- Attempt: c1748267-cb7b-4512-a609-e3eda007e450
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T10:55:26.491Z

## 実行結果

Static comparison at commit 81a55d6 covered all nine routes and their main positive effects. Some branch and response parity remains unverified; the entries below state those limits rather than asserting full parity.

## 変更Path

- なし

## 検証

- git show and git grep at 81a55d6: Read-only static inspection; no tests, probes, or service connections.

## Findings

- 報告（未検証）: createProject — TS route delegates to the project repository; Rust inserts a project, seeded roles and permissions, admin membership, map root, automation defaults and audit events, returning 201 with project ID and name. Detailed audit parity was not verified. Evidence: src/app/api/projects/creation-route-implementation.ts:200, src/control-server/persistence/project-repository.ts:761, crates/awop-control-plane/src/browser_project_create.rs:88.
- 報告（未検証）: readPersonalProjectRunners — TS settings owner and Rust read the owner's non-revoked runners, project bindings and CLI availability and return runner distribution information. TS falls back to unknown CLI availability when the availability read fails; Rust's combined SQL query instead fails the request if that query errors. Evidence: src/app/api/projects/[projectId]/settings/route-implementation.ts:282, src/control-server/persistence/project-settings-read-repository.ts:492, crates/awop-control-plane/src/browser_runner_settings.rs:180.
- 報告（未検証）: readProjectSettings — Both return project, automation, repositories, bound runners and runner distribution. TS also reads provider permissions internally, but its serializer omits providers from the HTTP response; Rust does not perform those reads. Other read-failure behavior was not fully compared. Evidence: src/control-server/persistence/project-settings-read-repository.ts:705, src/app/api/projects/[projectId]/settings/route-serialization.ts:349, crates/awop-control-plane/src/browser_project_settings.rs:83.
- 報告（未検証）: registerProjectRepository — Both verify the repository branch, register an active repository and return its identity and branch with 201; Rust also records ownership audit outcomes and returns conflict for an existing active identity. Full ownership-conflict branch parity was not verified. Evidence: src/app/api/projects/[projectId]/settings/route-implementation.ts:370, src/control-server/persistence/repository-ownership/repository-ownership-repository.ts:1092, crates/awop-control-plane/src/browser_repository_register.rs:31.
- 報告（未検証）: changeProjectAutomationSetting — Both update the selected automation setting with an expected version, increment the version and return the automation view; Rust writes an audit event and reports a version conflict when the row exists with a different version. Invariant and database-error mapping was not fully compared. Evidence: src/app/api/projects/[projectId]/settings/route-implementation.ts:500, src/control-server/persistence/project-settings-update-repository.ts:244, crates/awop-control-plane/src/browser_project_settings.rs:143.
- 報告（未検証）: unregisterProjectRepository — Both disable an active repository and return its disabled representation; Rust checks related work and bindings, audits accepted and rejected outcomes, and exposes not-found and safety-conflict responses. The complete safety predicate was not compared against the TS owner. Evidence: src/app/api/projects/[projectId]/settings/route-implementation.ts:455, src/control-server/persistence/repository-ownership/repository-ownership-repository.ts:1092, crates/awop-control-plane/src/browser_repository_disable.rs:22.
- 報告（未検証）: getProjectDeletionConfirmation — Both read project name and version for an admin and return the DELETE_PROJECT confirmation snapshot. No concrete response difference was established in this bounded inspection. Evidence: src/app/api/projects/[projectId]/route-implementation.ts:442, src/control-server/persistence/project-deletion-repository.ts:221, crates/awop-control-plane/src/browser_deletion.rs:65.
- 報告（未検証）: deleteProjectWithConfirmation — Both check the confirmation and delete project-owned data with cleanup recovery, returning a structured result; TS maps REQUEST_CONFLICT to HTTP 409, whereas Rust's deletion failure type has no REQUEST_CONFLICT outcome and maps non-rejection failures to 503. The reachability of the TS outcome was not established. Evidence: src/app/api/projects/[projectId]/route-implementation.ts:414, src/control-server/persistence/project-deletion-repository.ts:241, crates/awop-control-plane/src/project_deletion.rs:23, crates/awop-control-plane/src/browser_deletion.rs:195.
- 報告（未検証）: listProjects — Both return IDs and names for active memberships and issue a CSRF cookie when absent. TS explicitly deduplicates project IDs; Rust emits the query rows directly. Whether duplicate active memberships are possible was not verified. Evidence: src/app/api/projects/route-implementation.ts:51, src/control-server/persistence/project-list-read-model.ts:277, crates/awop-control-plane/src/browser.rs:448.

## Follow-up

- Compare the full repository-disable safety predicate, registration conflict mapping, automation failure mapping and deletion REQUEST_CONFLICT reachability before claiming complete branch parity.
