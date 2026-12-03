# port-census-source-only-operations 実行Summary

- Task: port-census-source-only-operations
- Worker: slot-3
- Attempt: ce6fe132-31e5-499a-8392-38b969b17920
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T13:42:35.898Z

## 実行結果

固定版のローカルソースから、旧版の process-owned worker 登録と Rust main の worker 起動、主要な実行タイミング、終了経路を比較した。登録された処理の直接の呼出先は列挙したが、各処理の間接呼出先全体と、定義されていて始動していない処理の網羅的な照合は完了していない。

## 変更Path

- なし

## 検証

- git ls-tree、git show、git grep による 26d9455 と 81a55d6 の対象ソース読み取り: 完了。実行時検証やテストは行っていない。git は一時キャッシュを作成できない警告を出したが、参照したソースは取得できた。

## Findings

- 報告（未検証）: 【観測・旧版の入口】26d9455 の src/instrumentation.ts:436-460 は NEXT_RUNTIME=nodejs のとき production owner を構成し、:458 で owner.start() を呼ぶ。owner の定義は src/auth/server-runtime-owner.ts:363、start は :759、initialize は :395。以下の行番号はすべて指定コミット内の行。
- 報告（未検証）: 【観測・旧版の起動時のみ】src/auth/server-runtime-owner.ts:417-429 で finalizer queue を条件付き作成し、:642-643 で resumePendingContinuations() を待つ。定義は src/control-server/persistence/runner-finalizer-command-queue.ts:808、各対象行の dispatchContinuation 呼出は :831。また owner :645 の remoteCancel.start() は、src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:115,172 により integratedRevertReadiness.recover() を呼ぶ。recover の定義は src/control-server/persistence/integrated-cancel-revert-readiness.ts:373。これらを定期登録とみなす根拠はない。
- 報告（未検証）: 【観測・旧版の safety 周期処理】src/auth/server-runtime-owner.ts:646-685 は safetyQueueProcess がある場合に三 worker を作成・開始する。liveness は HEARTBEAT/LEASE_EXPIRY、cancel は CANCEL/SAFE_STOP、result は EXECUTION_RESULT/EXECUTION_REPORT。createSafetyQueueWorker の定義は同 :165、start は :224-235 で即時 tick 後に設定間隔の setInterval。tick → runTick は :214-218、liveness の enqueueExpiredLeaseSafetyOperations は :205-206、全 lane の claimSafetyOperations は :175-177、processClaimedSafetyOperation は :187。各 repository 操作の定義は src/control-server/task-assignment/queue/queue-repository.ts:862、:1280、:1349。production 設定は src/auth/server-production-runtime.ts:592-620、:929、:1037。非 production で設定が一つもない場合は worker を構成しない。
- 報告（未検証）: 【観測・旧版の初期分析】src/auth/server-production-runtime.ts:1026-1027 は productionInitialAnalysis を有効化し、src/auth/server-runtime-owner.ts:493-502 は Runner transport が ENABLED の場合に transport を作成、:689-695 で createAutomaticInitialAnalysis().start() を呼ぶ。定義は src/control-server/analysis/automatic-initial-analysis.ts:31。start :214-218 は schedule のみで、:204-209 の初回 timeout 後に runOnce :197 → processPage :182 を呼ぶ。既定間隔は 5 秒で即時実行ではない。
- 報告（未検証）: 【観測・旧版の workflow 周期処理】src/auth/server-runtime-owner.ts:698-708 は createTaskWorkflowContinuationProcess().start() を常に呼び、poll callback :700 から resumePendingTaskWorkflows、条件付き :702-703 から resumeTaskWorkflowFinalizers を呼ぶ。各定義は src/control-server/workflow/task-workflow-production-continuation.ts:679 と task-workflow-production-persistence.ts:285。process の定義は task-workflow-continuation-process.ts:7、:25-30 は即時 tick と setInterval を登録し、設定がなければ既定 1 秒。tick :18-22 は重複実行を抑止する。
- 報告（未検証）: 【観測・Rust の起動条件】81a55d6 の crates/awop-control-plane/src/main.rs:107-112、:178-183、:281-340 が worker を選択・spawn する。service では analysis、git reports、lease expiry、workflow recovery を開始し、artifact recovery は storage がある場合に開始する。local preview では各 AWOP_LOCAL_* フラグが必要で、analysis・safety・workflow の有効化には Runner credential が必要。artifact recovery を明示有効化して storage がなければ起動エラー。
- 報告（未検証）: 【観測・Rust の周期処理 1】main.rs:283-288 → automatic_analysis.rs:57 run → :66 run_page（定義 :26）。最初に 5 秒 sleep し、その後ページ処理する。main.rs:290-295 → cancel_safety_outbox.rs:196 run → :218 run_batch（定義 :173）。main.rs:296-302 → runner_result_safety.rs:348 run → :370 run_batch（定義 :310）。main.rs:334-339 → lease_expiry_worker.rs:253 run → :260 run_batch（定義 :227）。これら safety worker は最初の設定間隔、未設定時 5 秒を待ってから実行する。
- 報告（未検証）: 【観測・Rust の周期処理 2】main.rs:303-309 → runner_remote_cancel_recovery.rs:133 run → :145 read_page（定義 :115）、:157 recover（定義 :30）。main.rs:310-317 → runner_workflow_finalizer_recovery.rs:535 run → :577 recover（定義 :86）、:602 recover_saved_continuation（定義 :104）。両者とも初回は設定間隔、未設定時 5 秒を待つ。main.rs:319-325 → runner_workflow_recovery.rs:135 run → :157 recover（定義 :11）は先にページを処理し、その後 :161 で 5 秒待つ。main の runner_session 経由の再公開は runner_session.rs:55,64-66 と runner_task_liveness.rs:26-27,37 にある。
- 報告（未検証）: 【観測・Rust の artifact 周期処理】main.rs:327-332 → artifact_recovery.rs:271 run。:272 の 15 秒 interval の初回 tick は即時で、:282 candidates（定義 :51）、:295 recover（定義 :72）、:303 artifact_retention::reconcile_retention_batch（定義 artifact_retention.rs:626）を呼ぶ。旧版では artifact cleanup recovery の定義 src/control-server/persistence/artifact-lifecycle/recovery.ts:514 と repository 構成 src/control-server/persistence/artifact-repository.ts:213 は確認できるが、今回確認した owner の起動登録からその定期実行は確認できない。定義や repository 作成だけを起動と扱わない。
- 報告（未検証）: 【観測・終了】旧版 src/instrumentation.ts:402-433 は NEXT_MANUAL_SIG_HANDLE=1 の場合に SIGINT/SIGTERM で owner.stop() を呼ぶ。owner :868-874 は workflowContinuation.stop()、各 worker.stop()、client.$disconnect() の順。workflow stop は task-workflow-continuation-process.ts:33-37、safety stop は server-runtime-owner.ts:238-245、analysis stop は automatic-initial-analysis.ts:220 で、各 timer を停止し進行中処理を待つ。起動失敗時も owner :738-749 で作成済み処理を停止し disconnect を試みる。
- 報告（未検証）: 【観測・Rust の終了】main.rs:342-353 は graceful shutdown 中の shutdown_signal 後に watch へ停止を通知し、serve 終了後にも通知して全 worker の join を待ち、pool.close() を呼ぶ。shutdown_signal 定義 :447-468 は SIGINT/SIGTERM で終了し、SIGUSR1 では intake.begin_drain() 後に終了シグナルを待つ。worker は各 loop の stop.changed() や stop 値を確認する。
- 報告（未検証）: 【比較】旧 safety worker と workflow continuation は開始直後に処理を試みる一方、Rust の safety、remote cancel、finalizer recovery は初回 sleep 後に処理する。旧 finalizer queue continuation と integrated revert readiness は owner 起動時に待機して一度実行されるが、Rust ではそれぞれに関連する recovery が条件付きの周期 worker として開始され、初回待機がある。両実装の候補集合や処理結果まで同等であるとは、この調査だけでは結論できない。

## Follow-up

- 残件: 各登録処理の間接呼出先を境界まで追跡し、旧版の controller restart reconciliation や artifact recovery を含む未登録候補について全呼出元を照合する。Rust 側も main から始動しない定義を確認し、対応関係とタイミング差の完全な一覧を確定する。
