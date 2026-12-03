# audit-queue-failure-output-dec03 実行Summary

- Task: audit-queue-failure-output-dec03
- Worker: slot-2
- Attempt: 801fa67f-e80f-4a5d-97ed-38ce5252eebb
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T15:45:16.594Z

## 実行結果

旧キューの4共有エラーと専用受付拒否の生成・一部の製品呼出経路、およびRustの主な対応入口を確認した。Task Plan作成経路の最終HTTP応答までは追跡できていないため、全エラーの外部返却コードは確定していない。

## 変更Path

- なし

## 検証

- 固定コミットの存在確認と対象ソースの読取り: 81a55d6と26d9455の存在を確認。調査対象の主要ファイルについて、作業ツリーと81a55d6の差分は表示されなかった。テストやキュー操作は実行していない。

## Findings

- 報告（未検証）: 観測事実: src/control-server/task-assignment/queue/queue-repository-contract.ts:12 は4コードを定義する。QUEUE_REPOSITORY_INPUT_INVALID、QUEUE_REPOSITORY_PROJECT_SCOPE_VIOLATION、QUEUE_REPOSITORY_INVARIANT_VIOLATION、QUEUE_REPOSITORY_WAITING_RESUME_NOT_READYは、各コードをプロパティに持つ例外ではなく、共有Errorの同一性をqueueRepositoryErrorCodeで識別する。
- 報告（未検証）: 観測事実: 専用のQueueRepositoryAdmissionErrorは同ファイル:27,40で生成され、codeとreasonCodeに拒否理由、retryAtに日時またはnullを保持する。4共有エラーとは異なる識別経路である。
- 報告（未検証）: 観測事実 — 旧版の製品呼出と返却: | 呼出元・実際の関数 | 対象エラー | 確認できた伝播・返却 |\n|---|---|---|\n| Project DashboardのreadDashboard → project-dashboard-read-model-reader.ts:595のlistQueuedEntries | 同関数で発生した共有エラー | route-implementation.ts:49のcatchがHTTP 503 PROJECT_DASHBOARD_UNAVAILABLEに変換する。内部コードは返さない。 |\n| Task Plan作成 → task-plan-workflow-admission.ts:222のenqueueApprovedTask | 4共有エラー | task-plan-repository.ts:203からrethrowWriteへ渡り、task-plan-repository-storage.ts:96は認識対象外の共有ErrorをTASK_PLAN_REPOSITORY_STORE_UNAVAILABLEに変換する。以降のHTTPコードは未確認。 |\n| 同じTask Plan作成 → enqueueApprovedTask、または同ファイル:154の直接拒否 | 専用受付拒否 | rethrowWriteはQueueRepositoryAdmissionErrorをそのまま再スローする。最終的なHTTP応答は未確認。 |\n| queue-repository.ts:1396のresumeWaitingTask | WAITING_RESUME_NOT_READYを含む共有エラー | 同ファイル:1455付近で再スローされる。指定範囲で製品呼出は確認できず、テスト呼出のみを確認した。 |
- 報告（未検証）: 観測事実: Rust 81a55d6の対応入口は、Dashboard GET /api/projects/{projectId}/dashboard がcrates/awop-control-plane/src/browser_dashboard.rs:35,83、RunnerのclaimとRESUMEがPOST /api/runner/v1/tasks/claimおよびrunner_task_receipt.rs:340–355、Browser担当変更がbrowser_assignment.rs:17,102である。Runner claimは容量・受付条件の一部をQUEUE_FULLに変換し、DB障害はHTTP 503 RUNNER_CLI_TASK_CLAIM_UNAVAILABLEとする（runner_task_receipt.rs:58,364,407）。これは旧共有Errorの各値と一対一に対応するという証拠ではない。
- 報告（未検証）: 観測事実: 旧版のRunner待機再開はqueueRepository.resumeWaitingTaskではなく、cli-task-receipt-production.ts:1477からresumeWaitingTaskInTransactionを直接呼ぶ。両者を同一の公開エラー経路として扱えない。
- 報告（未検証）: 根拠と限界: 移行資料docs/migrations/rust/2026-11-30-parity/error-contracts-and-responses.md:16も、キューの4共有エラーの各公開処理は照合が残ると記録している。今回の読取りだけでは、4種類それぞれの到達可能性と全製品入口の最終応答を実証できない。

## Follow-up

- Task Plan作成を呼ぶ実際のRunner会話配送・Browser操作から、TASK_PLAN_REPOSITORY_STORE_UNAVAILABLEとQueueRepositoryAdmissionErrorの最終HTTP変換まで、固定コミットの呼出チェーンを追加で追跡する。
- Rustの初期Plan enqueueと待機再開の各拒否理由・HTTP応答を旧経路と個別に対応付ける。
