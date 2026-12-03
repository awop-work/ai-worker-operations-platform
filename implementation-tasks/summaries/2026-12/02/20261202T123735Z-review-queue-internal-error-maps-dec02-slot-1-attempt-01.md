# review-queue-internal-error-maps-dec02 実行Summary

- Task: review-queue-internal-error-maps-dec02
- Worker: slot-1
- Attempt: 7ee1a09d-8ed7-47c6-b6b4-6d7973f531ef
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T12:37:35.169Z

## 実行結果

固定版 26d9455 と 81a55d6 をローカルで照合した。旧5契約の失敗種別は列挙できたが、Queue、Cancel、Outbox、Result の各消費経路と Rust の対応を網羅できていないため、互換性全体は未判定。確認済みの消費上の違いは以下のとおり。

Queue: queue-repository-contract.ts は INPUT_INVALID、PROJECT_SCOPE_VIOLATION、INVARIANT_VIOLATION、WAITING_RESUME_NOT_READY の4種を定義する。queue-repository.ts は識別関数で既知エラーを再送出する箇所があり、判定した箇所では4種を個別分岐していない。別の admission error は reasonCode、retryAt、rejection を保持し、task-plan-repository-storage.ts はそのまま再送出する。admission の全コードは PROJECT_RUNNABLE_QUEUE_LIMIT、SERVICE_RUNNABLE_QUEUE_LIMIT、PROJECT_HIGH_LOAD_JOB_QUEUE_LIMIT、SERVICE_HIGH_LOAD_JOB_QUEUE_LIMIT、PROJECT_CLAIM_LIMIT、SERVICE_CLAIM_LIMIT、PROJECT_LEASE_LIMIT、SERVICE_LEASE_LIMIT、PROJECT_CHANGE_RESERVATION_LIMIT、SERVICE_CHANGE_RESERVATION_LIMIT、EXECUTION_LIMIT_DENIED、PROJECT_OUTBOX_LIMIT、SERVICE_OUTBOX_LIMIT、SAFETY_CAPACITY_LIMIT、ADMISSION_POLICY_INCOMPLETE（旧 queue-admission.ts:45）。各 Queue 利用箇所の Rust 対応は未判定。

Claim reservation: 旧 claim-reservation-transaction-contract.ts は INVALID_INPUT、INELIGIBLE、VERSION_CONFLICT、RESERVATION_CONFLICT、REPLAY_CONFLICT、RESUME_NOT_ALLOWED、PERSISTENCE_ERROR と上記 admission コードを定義する。旧 web-self-task-receipt.ts:56 は admission の reasonCode と retryAt を返し、VERSION_CONFLICT を TASK_ASSIGNMENT_CONFLICT、PERSISTENCE_ERROR を TASK_ASSIGNMENT_UNAVAILABLE、他を gateReason または旧コード付き RECEIPT_REJECTED に変換する。旧 cli-task-receipt-production.ts:498 は replay→OPERATION_CONTENT_MISMATCH、resume→EXECUTION_NOT_RESUMABLE、version→OPERATION_STALE、reservation と admission limit→QUEUE_FULL、その他→fallback とする。旧 child-task-receipt-transaction.ts:641 は code と message を子ごとの結果に残し、INELIGIBLE の場合のみ eligibility reasons を付ける。Rust claim_reservation.rs:18 の ReceiptError は InvalidInput、Ineligible、VersionConflict、ReservationConflict、ReplayConflict、Persistence で、SQLSTATE 40001/40P01 を VersionConflict、23505/23P01 を ReservationConflict に変換する。Rust runner_task_receipt.rs:403 は admission 拒否を QUEUE_FULL にし、replay/version/reservation をそれぞれ OPERATION_CONTENT_MISMATCH/OPERATION_STALE/QUEUE_FULL に変換する。Rust browser_task_receipt.rs:232 は admission を Capacity で伝え、ReceiptError の version/replay を Stale、reservation を QUEUE_FULL、persistence を Database、その他を TASK_NOT_RECEIVABLE に変換する。旧 Web の gateReason の到達条件、resume と child receipt の対応・公開差は未判定。

Cancel terminal: 旧 cancel-terminal-transaction-contract.ts は INPUT_INVALID、NOT_FOUND、NOT_READY、STATE_CONFLICT、VERSION_CONFLICT、IDENTITY_CONFLICT、PERSISTENCE_ERROR を定義し、field 指定時はコード別メッセージより field を優先し、retryable を保持する。旧 cancel-terminal-transaction-input.ts:83 は retryable と DB conflict を serialization conflict として識別する。旧 remote-cancel-handoff-repository.ts:766 は全種類を STATE_CONFLICT に変換し field があれば field、なければ code を渡す。Rust runner_remote_cancel_terminal.rs は複数の条件を Failure::Conflict にし、runner_remote_cancel_result.rs:31 は Conflict を 503 REMOTE_CANCEL_HANDOFF_REPOSITORY_RESULT_CONFLICT、Database を 503 PERSISTENCE_ERROR とする。各旧コードの発生条件、retry、field と Rust の対応は未判定。

Command outbox: 旧 command-outbox-repository-contract.ts は INPUT_INVALID、PROJECT_SCOPE_VIOLATION、IDENTITY_CONFLICT、STORE_UNAVAILABLE、INVARIANT_VIOLATION を定義し、input の field をメッセージに含める。旧 command-replay-repository.ts:153 は PROJECT_SCOPE_VIOLATION を replay の同種エラー、他を STORE_UNAVAILABLE に変換する。旧 command-result-repository-support.ts:106 も project scope のみ区別し他を result store failure に変換する。旧 claim-reservation-transaction.ts:716 は IDENTITY_CONFLICT を RESERVATION_CONFLICT に変換する。Rust claim_reservation.rs:316 の outbox insert は SQL error を ReceiptError に変換するが、他の各利用箇所は未判定。

Command result: 旧 command-result-repository-contract.ts は INPUT_INVALID、PROJECT_SCOPE_VIOLATION、STORE_UNAVAILABLE、INVARIANT_VIOLATION、IDENTITY_CONFLICT、OPERATION_UNKNOWN、AUTHORIZATION_DENIED、AUTHORIZATION_AUDIT_APPEND_FAILED を定義する。旧 validation-result-acceptance.ts:637 は順に project scope、command not found、result stale、result duplicate に対応する4種類を分け、それ以外を persistence にまとめる。旧 finalizer-commit-result-reconcile.ts:711 は IDENTITY_CONFLICT を専用メッセージ、他を一般 persistence メッセージに変換する。Rust の対応する全 result 消費者と外部応答は未判定。

要件 requirements/10-deployment-and-quality.md:91 は移植後も公開 API と既存永続形式の維持を

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455^{commit}; git rev-parse --verify 81a55d6^{commit}: 両固定版を確認。read-only 環境のため Git が一時キャッシュ作成警告を出したが、commit ID は取得できた。
- git show / git grep（指定された旧ソース、呼出元、Rust ソースの固定版）: 静的に部分照合。実行テストや DB 検証は行っていない。

## Findings

- なし

## Follow-up

- Queue の4種と admission 全種について、呼出元ごとの外部伝達と Rust の対応を追跡する。
- Claim の Web gateReason、resume、child receipt について到達可能な条件と公開差を確定する。
- Cancel の各コード・field・retryable、および Outbox/Result の各消費者を Rust の分岐・状態・応答まで照合する。
