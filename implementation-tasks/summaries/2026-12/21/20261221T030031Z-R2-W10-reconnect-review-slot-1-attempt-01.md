# R2-W10-reconnect-review 実行Summary

- Task: R2-W10-reconnect-review
- Worker: slot-1
- Attempt: 83438791-a89a-42f2-bd8f-4a0adb28b342
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-21T03:00:31.759Z

## 実行結果

指定基点からの追跡済み11ファイルと新規5ファイルを静的レビューした。通常起動、HTTP登録、固定Workflowへの接続、再試行の重複防止と3回上限を確認した。期限判定、停止照合、手動再開後の中止、実行枠の扱いに修正が必要な経路がある。実装・DB試験は実行していない。

## 変更Path

- なし

## 検証

- git branch --show-current / git rev-parse HEAD: phase-2/r2-w10、e7afab9a5e63b87252d2d6d598884bb2967a6f0f を確認。
- git diff e7afab9a5e63 / git ls-files --others --exclude-standard（指定範囲）: 追跡済み差分と未追跡の復旧処理・試験を確認。レビュー終了時にも対象一覧を照合した。
- 指定Ticket・要件・設計・Protocol・Runner・固定Workflow・Control Planeの静的照合: AWOP-17-23-C1、関連5件、AC-08・AC-18、期限処理、認証、停止証明、再試行、予約、履歴、取消処理と専用DB試験コードを照合した。
- ビルド・実行・専用PostgreSQL試験: 契約に従い未実施。以下はコードから判断した結果で、実DBでの再現結果ではない。

## Findings

- 報告（未検証）: [P1] 30分経過後の通常結果を定期処理より先に受理できる — crates/awop-control-plane/src/runner_task_plain_result.rs:96-109、runner_task_receipt/recovery_test.rs:175-198。失敗通知には新しい待機遷移があるが、通常のWorkflow結果はrunner_task_liveness.rs:230-239から別経路へ進む。固定Workflowのexecution_result.rs:49-121は有効なLeaseとIN_PROGRESSを確認する一方、開始から30分の期限を確認しない。Heartbeatが継続し、期限直後に成功結果が定期処理へ先着すると、検証命令の発行などが可能になる。workflow_recovery.rs:43,88の期限条件は保存結果の復旧に限られる。requirements/04-workflow.md:253に合わせ、通常結果の確定時にもDB時計で期限を確認する必要がある。
- 報告（未検証）: [P1] 定期処理が先に検出したタイムアウトで再試行まで到達できない場合がある — crates/awop-control-plane/src/runner_task_recovery.rs:403-434、runner_execution_recovery.rs:55-60。定期処理がWAITINGへ移した後は通常のSTART失敗結果が拒否される。START結果が未保存のままSTOP成功とCheckpointが届いても、固定Workflowのstop_result/checkpoints.rs:56-62,190-204は完了操作の結果行を要求するためVERIFIEDにならない。STOP未受領でローカル記録を照合した場合も自動処理はcheckpointReceiptを必須とし、SYSTEM待機は手動再開できない。recovery_test.rs:205-215,245-247のtimeoutケースはCheckpointを送らずLease解放で終了し、retryケースは先に失敗結果を保存するため、この順序を検証していない。
- 報告（未検証）: [P1] 検証工程に進んだTaskの通信断を照合できない — crates/awop-control-plane/src/runner_task_recovery/context.sql:55-58、runner_task_recovery.rs:468-473。通常の実装結果を受理すると固定Workflowのexecution_result/implementation.rs:373-389がTask版を進めてVALIDATEを発行し、task_state_store.rs:59-68が切断時にさらに版を進める。この時点で初回STARTのresult_task_versionは現在版の一つ前という条件に一致しない。さらに既存のTASK_WORKFLOW_RESULTとVALIDATEも一律に拒否される。正常な実装完了後にテスト中断した場合まで再開不能になり、オフライン停止ではLease解放にも到達しない。requirements/05-local-runner.md:125とAC-08が求める未完了テストの再実行を妨げる。
- 報告（未検証）: [P1] 手動再開後の中止で新しいLeaseが旧実行の停止判定を妨げる — crates/awop-control-plane/src/runner_task_resume.rs:57-61,168-174、runner_task_receipt/recovery_test.rs:389-409。手動再開は固定Workflowのresume_persistence.rs:297-380,561-586で旧ExecutionをWAITINGのまま残し、同一Claimに新Leaseを作る。cancel_persistence.rs:150-159,194-197は旧実行の停止判定にClaim全体のHELD Leaseを使うため、新しいLeaseがあると旧実行も未停止と判定してStopTargetUnavailableを返す。再開が先に確定し、最新のTask版で中止し直した場合にも発生する。旧実行のSessionとLeaseを対応付けて判定し、再開後の中止を専用DBで確認する必要がある。
- 報告（未検証）: [P1] Git差異のCancel ReviewがRunner全体の受領を止める — crates/awop-control-plane/src/runner_task_recovery.rs:209-229。停止確認後の差異でCANCELINGとOPENのCancel Reviewを保存するが、固定Workflowのavailability_cleanup.rs:353-391はCANCELINGの実行が一件でもあればfalseを返す。runner_availability_device.rs:215-222は再接続後のRunnerをPAUSEDに保ち、別Taskの再試行もexecution_recovery.rs:159で拒否される。Leaseの解放だけではAC-18とrequirements/07-conflict-and-gates.md:358が求める実行枠の再利用が成立しない。recovery_test.rs:328-340は別Taskの受領を確認していない。
- 報告（未検証）: [P1] 確認済みの旧CLI受領を再開する既存経路が新しい必須条件で拒否される — crates/awop-control-plane/src/runner_task_resume.rs:57-61。runner_finalizer_automatic_test/submission.rs:654-706,731-780の既存専用DB試験は、旧受領・本人・提出先の確認後にACCEPTEDとDUPLICATEを期待する。tests/fixtures/legacy_submission.sql:3-9の旧STARTにはexpected_task_versionも新しいWorkflow発行証明もなく、runner_task_recovery/context.sql:58-68を満たせない。単に報告を試験へ追加しても解消しない。AWOP-17-11-C4:46の旧受領に対して、安全な停止照合と既存の出所確認を両立する経路が必要。
- 報告（未検証）: [P1] 改善解析が先に実行枠を取得しても自動再試行を予約できる — crates/awop-control-plane/src/runner_execution_recovery.rs:101-146。旧Lease解放後、runner_improvement_analysis.rs:194-210,233-259で同じRunnerの改善解析がRUNNINGになれる。固定Workflowのexecution_recovery.rs:201-225が使うrunner_receipt.rs:471-484の空き判定はexecutionsだけを参照するため、その後に再試行のExecutionとLeaseを作成できる。runner_task_command_claim.rs:142-158は解析中のSTART配信を止めるため、未配信のままLeaseが失効し得る。requirements/05-local-runner.md:88に合わせ、予約確定前にも同じ実行枠の占有状態を確認すべき。
- 報告（未検証）: [P2] オフライン再開後も旧Sessionの命令が容量に残る — crates/awop-control-plane/src/runner_task_recovery.rs:188-208。期限切れLeaseを解放しても、未応答のSTARTと未配信のSTOPを終了状態に移していない。固定Workflowのtask_command_claim.rs:76-82は旧Sessionや後続実行のある命令を配信せず、claim_reservation.rs:131-132はPENDINGとSENTを容量に算入する。通信断と手動再開を繰り返すと、配信不能な命令が上限を消費する。実際に確認していないSTOP成功を作らず、旧命令を失効させる処理が必要。
- 報告（未検証）: [P2] Git報告の監査待ちを結果不明として中止に確定する — crates/awop-control-plane/src/runner_task_recovery.rs:175-188,209-229,266-275。固定Workflowのgit_operation_report.rs:97-103,134-163では成功報告もoutcome=ACCEPTEDのPENDINGとして保存される。監査Workerの処理前に照合が届くと、statusがACKNOWLEDGEDではないことだけでunsafe_gitとなり、全項目MATCHでもCancel Reviewへ進む。監査Workerが先なら同じ報告で再開可能になる。監査待ちの間は再開を保留し、結果不明が確定した場合と区別する必要がある。
- 報告（未検証）: [P2] 失敗通知の応答消失後に同一結果を再送しても保存済み結果を照会できない — crates/awop-control-plane/src/runner_task_plain_result.rs:39-69,116-125,136-153。初回のbegin_failureでTaskとExecutionがWAITINGになりTask版も進む。直後に同じSessionから同じ失敗結果を送ると、固定Workflowのtask_ingress.rs:114-121のRESULT認可で拒否され、plain_result::replayまで到達しない。重複実行は防げるが、初回の受理をRunnerが確認できない。旧Sessionの拒否を維持した上で、同じ認証対象・結果ID・内容の再送だけを副作用なしで確認できるようにする必要がある。

## Follow-up

- 専用DBで、定期処理先着のタイムアウトから停止・照合・新規START取得まで、期限直後の通常成功結果、検証中の切断、手動再開直後の中止、Git監査の前後、Cancel Review中の別Task受領、改善解析との実行枠競合を追加確認する。既存のfinalizer_legacy_resume_issues_only_for_the_new_executionも対象に含める。
- 再試行回数は固定Workflowのexecution_recovery.rs:231-239が同じTaskの失敗と対応する再試行命令を数えて3回で拒否し、runner_execution_recovery.rs:117-146が証明・再試行・提出先引継ぎを同一Transactionで確定することを静的に確認した。新固定Protocolでの2回目以降の実動確認は契約どおりCoordinator担当。
- 再計画判定について、runner_execution_recovery.rs:112-116はRETRYABLEとreplanRequired=falseを固定している。通常の評価結果や未解決Gateを除外する処理は確認したが、許可された資料では、非ゼロ終了やタイムアウトのうち再計画が必要な失敗を識別する追加の正式な判定根拠を確認できなかった。recovery_test.rs:188-197の未知フィールド拒否だけで十分か確認が必要。
- 照合受領後、開始前に再度接続が切れた場合の扱いを確認する。runner_task_recovery.rs:145-150,458-461は旧Executionごとに一報だけ保存し、利用時には報告時のSessionを要求する。Runner側のruntime/task_recovery.rs:585-607もSession変更後の保存済み報告を再送しない。旧証明を流用せず再照合する方法は、現行Protocolの一実行一報という制約を含めて整理が必要。
