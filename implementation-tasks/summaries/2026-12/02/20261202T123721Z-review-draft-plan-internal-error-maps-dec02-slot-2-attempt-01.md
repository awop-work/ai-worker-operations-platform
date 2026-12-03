# review-draft-plan-internal-error-maps-dec02 実行Summary

- Task: review-draft-plan-internal-error-maps-dec02
- Worker: slot-2
- Attempt: 92fed26a-3eda-40ff-bb88-26fc0d99610c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T12:37:21.375Z

## 実行結果

参照版 26d9455 の旧定義と一部の消費箇所、81a55d6 の Rust Validation 処理を読み取り専用で調査した。全エラーと Rust の応答までの対応付けは完了していないため、互換性の判定は保留する。requirements/10-deployment-and-quality.md:91 は移植後も公開 API と既存永続形式を維持すると定める。旧 Cancel Revert では readiness が失敗コードを reasonCode として保持し、Binding repository は一部のコードをまとめて変換する。旧 Validation では persistence error を他の acceptance error と区別して Runner ingress の可用性判定に使用する。Rust の runner_workflow_validation.rs:100 は複数の不正条件を Option::None にまとめ、runner_workflow_explore_continuation.rs:295 で受け取るが、最終応答までの対応は未確認。ファイル変更や実行テストは行っていない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455^{commit} / 81a55d6^{commit}: 両参照コミットの存在を確認。Git は read-only 環境で /tmp のキャッシュを作れない警告を出したが、参照の読み取りは成功。
- git show / git grep、対象 requirements の rg: 旧6定義、主要な消費箇所の一部、Rust Validation の正規化処理を静的に確認。実行テストおよび全経路の照合は未実施。

## Findings

- なし

## Follow-up

- 旧 contract-draft の INPUT_INVALID、PROJECT_SCOPE_VIOLATION、REQUEST_NOT_FOUND、NOT_FOUND、STATE_CONFLICT、REQUEST_VERSION_CONFLICT、VERSION_CONFLICT、DUPLICATE、RESULT_STALE、STORE_UNAVAILABLE、INVARIANT_VIOLATION を、repository の再送出以降の各消費者と Rust の対応分岐まで照合する。原典: src/control-server/persistence/contract-draft/contract-draft-contract.ts:16、contract-draft-repository.ts:440,873。
- 旧 Cancel Revert の INPUT_INVALID、PROJECT_SCOPE、SOURCE_REQUIRED、SOURCE_STALE、SOURCE_MISMATCH、DIRECT_REVERT、POST_REQUIRED、POST_UNCONFIRMED、POST_MISMATCH、DONE_CONDITIONS について、readiness の reasonCode と Binding repository の変換先それぞれに対応する Rust 条件・外部応答を確認する。原典: src/control-server/workflow/finalizer/cancel-revert-evidence-contract.ts:13、cancel-revert-evidence.ts:420、src/control-server/persistence/cancel-revert-binding-repository.ts:946。
- 旧 Task Plan の INPUT_INVALID、PROJECT_SCOPE_VIOLATION、APPROVAL_REQUIRED、APPROVED_VERSION_STALE、SCOPE_VIOLATION、REQUEST_STATE_CONFLICT、PLAN_NOT_FOUND、TASK_NOT_FOUND、VERSION_CONFLICT、STORE_UNAVAILABLE、INVARIANT_VIOLATION を照合する。Explore の mapNestedError は全 Task Plan error を IMPLEMENTATION_TASK_FAILED に変換し field と元 code を causeCode として渡すが、その他の消費者と Rust 側は未判定。原典: src/control-server/persistence/task-plan-repository-errors.ts:3、src/control-server/workflow/explore-result-acceptance/explore-result-acceptance.ts:1034。
- 旧 Request Plan の INPUT_INVALID、AUTHORIZATION_DENIED、PROJECT_SCOPE、RUNNER_WAITING、RUNNER_UNAVAILABLE、STALE、DUPLICATE、CONFLICT、REAPPROVAL_REQUIRED、UNAVAILABLE を各呼出元と Rust に対応付ける。旧 Request route では INPUT_INVALID、RUNNER_UNAVAILABLE、AUTHORIZATION_DENIED を個別に扱い、PROJECT_SCOPE・STALE・DUPLICATE・CONFLICT を conflict 応答にまとめる。残りは requestApiErrorResponse に委譲するため、最終応答はその先の確認が必要。原典: src/control-server/request/request-plan-errors.ts:1、src/app/api/projects/[projectId]/requests/route-implementation.ts:150。
- 旧 Explore の INPUT_INVALID、PROJECT_SCOPE_VIOLATION、RESULT_INVALID、RESULT_STALE、COMMAND_NOT_FOUND、COMMAND_MISMATCH、ACTOR_MISMATCH、CURRENT_EXECUTION_REQUIRED、TASK_STATE_INVALID、NEXT_ACTION_REQUIRED、NEXT_ACTION_INVALID、INVESTIGATION_INSUFFICIENT、EVIDENCE_CONFLICT、IMPLEMENTATION_TASK_FAILED、STATE_TRANSITION_FAILED、PERSISTENCE_ERROR を、利用箇所と Rust の分岐・状態・応答まで照合する。原典: src/control-server/workflow/explore-result-acceptance/explore-result-acceptance-contract.ts:14。
- 旧 Validation の INPUT_INVALID、PROJECT_SCOPE_VIOLATION、COMMAND_INVALID、COMMAND_NOT_FOUND、COMMAND_MISMATCH、RESULT_INVALID、RESULT_STALE、EXECUTION_MISMATCH、RESULT_DUPLICATE、PERSISTENCE_ERROR について、Rust の Rejected と永続化失敗の各最終応答を含めて照合する。旧 mapPersistenceError は replay の実行・session・世代などの不一致を RESULT_STALE に、operation・payload 不一致を COMMAND_MISMATCH に変換する。原典: src/control-server/workflow/validation-result-acceptance/validation-result-acceptance-contract.ts:1、validation-result-acceptance.ts:621、src/control-server/runner-transport/task-transport.ts:2757。
