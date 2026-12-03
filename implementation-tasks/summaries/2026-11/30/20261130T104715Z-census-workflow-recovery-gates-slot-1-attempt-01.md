# census-workflow-recovery-gates 実行Summary

- Task: census-workflow-recovery-gates
- Worker: slot-1
- Attempt: 286680bb-5742-49e7-aa79-024a2e5316b0
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T10:47:15.141Z

## 実行結果

At 81a55d6, both TS and Rust can advance an already persisted workflow result during a temporary new-execution admission hold, subject to their currentness and authorization checks. Neither recovery path transfers an old result to a different runner session ID; a disconnected or closed original session prevents the background recovery considered here.

## 変更Path

- なし

## 検証

- Static inspection of git objects at 81a55d6: Completed. No probes, tests, external connections, or repository modifications.

## Findings

- 報告（未検証）: Admission hold: TS resumePendingTaskWorkflows selects pending results for connected sessions and calls resumeTaskWorkflowContinuations; that path has no execution-admission hold check. It authorizes the stored result, validates it, and continues in a serializable transaction. Continuation can append a pending next-stage command or change task state. The TS hold applies to enterNewExecution instead. See src/control-server/workflow/task-workflow-production-continuation.ts:623, :679, :392 and src/control-server/execution-admission.ts:19.
- 報告（未検証）: Admission hold: Rust service starts run_workflow_recovery with a pool and shutdown receiver, without Intake. Its five-second scan calls recover, which calls explore::accept and commits if its fences pass. Intake rejects Lane::NewExecution during a hold; recovery itself does not acquire that lane. See crates/awop-control-plane/src/main.rs:110 and :319, runner_workflow_recovery.rs:11 and :135, runner_workflow_explore_continuation.rs:110, and runtime.rs:190.
- 報告（未検証）: Delivery differs from new execution admission: in Rust, a normal command claim can first recover pending results and then claim a command through Purpose::Delivery; the claim path reauthorizes the connected session after recovery. Delivery still requires the applicable session, lease, scope and outbox checks. Thus a hold is not evidence that existing result processing or delivery has stopped. See crates/awop-control-plane/src/runner_task_command_claim.rs:218 and :263 and lease_store.rs:84.
- 報告（未検証）: Disconnect or session ID change: TS restart selection requires the execution's original session to be CONNECTED and not closed; the per-session candidate query matches the execution's runner and session. assertWorkflowCurrent also requires the execution and an unexpired held lease to match the result trace's runner, session and generation. A new session ID alone cannot resume that old result. See src/control-server/workflow/task-workflow-production-continuation.ts:65, :623 and :679.
- 報告（未検証）: Rust's candidate scan does not itself filter on connected session, but recover obtains the execution's runner and session and requires connected_runner for that exact session and current generation. The active-workflow query additionally binds the outbox, execution and held, unexpired lease to that session. A disconnected or closed session is rejected; a different connected session does not substitute for it. Runner status OFFLINE alone is distinct: connected_runner permits OFFLINE when the exact session remains CONNECTED and open. See crates/awop-control-plane/src/runner_workflow_recovery.rs:16 and :94, runner_session.rs:274, and runner_workflow_explore_continuation.rs:47.
- 報告（未検証）: Both decisions remain conditional rather than guarantees of progress. TS leaves failed candidates pending after authorization, validation, identity or transaction failures. Rust checks current generation, latest execution and approved contract, active claim, lease, membership and bindings, plus immutable result and evidence identity; failures are retried by later scans. See src/control-server/workflow/task-workflow-production-continuation.ts:650 and :671 and crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:72 and :203.

## Follow-up

- なし
