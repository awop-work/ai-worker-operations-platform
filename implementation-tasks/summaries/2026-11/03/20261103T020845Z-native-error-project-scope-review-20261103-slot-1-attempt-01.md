# native-error-project-scope-review-20261103 実行Summary

- Task: native-error-project-scope-review-20261103
- Worker: slot-1
- Attempt: 0aef8f58-a925-49ba-a98e-0a7c6d12e076
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-03T02:08:45.995Z

## 実行結果

The candidate preserves the Project Context checks themselves, but moving the denial code from error.code to error.cause changes existing Control Plane error handling and leaves an unchanged unit test expecting the old shape.

## 変更Path

- なし

## 検証

- Read-only comparison of baseline.json and the four candidate files against current source: Completed. No tests, processes, database connections, or network operations were run under this task contract.

## Findings

- 報告（未検証）: Observed — Error classification regression: src/control-server/persistence/specification-intent-review-repository.ts:92 reads error.code and maps PROJECT_SCOPE_DENIED to SPECIFICATION_INTENT_REVIEW_PROJECT_SCOPE_DENIED. A missing or forged context reaches that handler through both save validation at lines 384–392 and read validation at lines 951–963. The candidate supplies only error.cause, so these paths instead return SPECIFICATION_INTENT_REVIEW_INPUT_INVALID. Reads and writes remain rejected before DB access, but the repository code and message change; src/control-server/request/request-plan-control.ts:984 maps the two repository codes to different control errors. Update this consumer to recognize the new representation and verify the resulting API behavior.
- 報告（未検証）: Observed — An unchanged test still expects error.code: tests/unit/awop-04-13-initial-plan-admission.test.ts:112 expects PROJECT_SCOPE_DENIED for a fabricated context. src/control-server/persistence/task-plan-workflow-admission.ts:48 calls requireProjectContext directly before producer admission, so the candidate still prevents admission but this assertion will fail. The changed tests do not cover this consumer.
- 報告（未検証）: Observed — The candidate retains frozen context issuance and the process-shared WeakSet check in src/control-server/persistence/project-context.ts:30–72 and 100–128. A raw Project ID, decoded object, or copied context remains untrusted. createProjectContext itself is a consistency-token issuer, not an authorization check; authorization must precede its use.
- 報告（未検証）: Observed — Context, reference, and parent/child comparisons remain equivalent at candidate project-context.ts:138–189. Rejections retain the fixed message 'Project scope is unavailable.' and fixed value PROJECT_SCOPE_DENIED, now in cause rather than code; the examined rejection construction does not include Project IDs. The error-family type, creator, and guard are removed. The three changed tests update their assertions for cause; the unit tests still cover forged contexts, mismatch, ID secrecy in messages, and boundary values.
- 報告（未検証）: Observed — The changed integration test at tests/integration/awop-01-04-project-scope.test.ts:181 checks a cross-project relation and a database constraint, but it is gated by RUN_DATABASE_INTEGRATION and a dedicated loopback awop_test database. Its historical ticket evidence and the coordinator's reported isolated typecheck and focused tests do not establish a pass for this candidate's real DB or cross-route behavior.
- 報告（未検証）: Proposal — Preserve the direct built-in Error design while adapting Control Plane consumers that inspect the old code, including specification-intent review and the unchanged admission test. Add focused coverage of the repository mapping and its downstream route response rather than treating authorized Protocol compatibility breakage as authorization to change these internal outcomes.

## Follow-up

- Run the affected unit tests, including awop-04-13-initial-plan-admission, after consumer corrections.
- Run the candidate's Project Context integration test against the dedicated test database and verify cross-route/API denial code, message, and Project ID secrecy. These checks remain unverified in this read-only review.
