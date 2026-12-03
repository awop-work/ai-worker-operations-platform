# classify-runner-cleanup-helpers-dec02 実行Summary

- Task: classify-runner-cleanup-helpers-dec02
- Worker: slot-2
- Attempt: ad8c8fc3-9264-4b8e-80ff-039b08096a43
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-02T14:18:40.958Z

## 実行結果

固定コミット 84ab9b8 の対象ファイルにある実行時 export 7 関数を、f25d5bc の Rust 実装と通常 Runner の呼出経路に照合した。cleanup の判断は通常 Runner でも使用される一方、Rust の汎用 reconnect::reconcile は直接ライブラリ用で、通常 Runner は別の recovery 経路を使う。ファイル変更や外部接続は行っていない。

## 変更Path

- なし

## 検証

- git show 84ab9b8:src/recovery/reconnect-reconcile-cleanup.ts と呼出元・契約の読取: 実行時 export は cleanupSummary、cleanupFailure、hasCleanupBlock、stoppedObservation、isRemoteObservation、isGitOperationReconcileResult、isGitOperationReconcilePort の7関数。すべて src/recovery/reconnect-reconcile.ts:27-34 から使用され、旧通常 Runner は src/runtime/main.ts:151,626,721 で reconciler を構築する。
- cleanupSummary／cleanupFailure／hasCleanupBlock の固定コミット間照合: 旧 src/recovery/reconnect-reconcile-cleanup.ts:30-61 は state、attempts、maxAttempts=4、retryIntervalMs=5000、FAILED 時のみ reasonCode=CANCEL_CLEANUP_FAILED、manualRetryAllowed、availableTransitionAllowed、任意 failure、failureRecordStatus を返す。failure は stage、observed=FAILED、safeState=PAUSED。未定義 state は非ブロック、それ以外は IN_PROGRESS／FAILED または AVAILABLE 遷移不可ならブロック。旧呼出元 src/recovery/reconnect-reconcile.ts:767-815,817-850,1058-1105。Rust crates/awop-runner/src/recovery/cancel_cleanup.rs:3-5,27-40,66-75,96-110,122-179,182-218 は同じ上限・間隔・理由と状態遷移を持ち、Failed は明示 retry、Completed は confirm および available 成功後に受領可。Rust の公開状態は failure stage と failure_recorded の bool を保持し、旧 summary オブジェクトを返さない。通常 Runner は runtime.rs:313-329 と runtime/task_cli.rs:283-301 から installed_cleanup.rs:189-219 を使用する。
- stoppedObservation の固定コミット間照合: 旧 src/recovery/reconnect-reconcile-cleanup.ts:63-66 は plain record の own data property stopped が厳密に true の場合だけ true。src/recovery/reconnect-reconcile-input.ts:62-70,88-98 は accessor や取得不能値を採用しない。Rust cancel_cleanup.rs:16-21,144-160 は型付き Stopped のみ採用し Running、Unknown、error は STOP 失敗として再試行する。通常 Runner の installed_cleanup.rs:134-142 は recovery.stopped() の true を Stopped、それ以外を Unknown とし、local.rs:171-173 で停止確認を行う。直接ライブラリの reconnect.rs:219-220 は Stopped 以外を OldExecutionNotStopped とする。
- isRemoteObservation の固定コミット間照合: 旧 src/recovery/reconnect-reconcile-cleanup.ts:68-72 は plain record の own data status が OBSERVED または UNCONFIRMED なら型検査成功。呼出元 reconnect-reconcile.ts:628-650 は対象ゼロなら成功、port 不在・例外なら REMOTE_OBSERVATION_UNAVAILABLE、不正値または UNCONFIRMED なら REMOTE_OPERATION_UNCONFIRMED、OBSERVED なら対象を返す。Rust の直接ライブラリ reconnect.rs:73-78,231-236 は external_confirmed の bool が false なら ExternalUnconfirmed。固定ソース内でこの trait の実装は同ファイルのテスト用 Fake のみ。通常 Runner の local.rs:213-245 は未確認 external が空でなければ ExternalUnconfirmed とし、この旧 aggregate status 判定を呼ばない。
- isGitOperationReconcileResult／isGitOperationReconcilePort の固定コミット間照合: 旧 src/recovery/reconnect-reconcile-cleanup.ts:74-150 は port の reconcile が関数かを検査し、結果は outcome が RECONCILED／WAITING／MISMATCHED、resumeAllowed が RECONCILED と同値、taskId・runnerId が有効、operations が配列で、各要素は許可3項目のみ、有効かつ重複しない operationId、指定された期待 ID 集合との完全一致、許可された operation outcome と notificationStatus の整合を要求する。呼出元 reconnect-reconcile.ts:652-698,1198-1205 は空配列を成功、不在を DEPENDENCY_UNAVAILABLE、例外を GIT_OPERATION_REPORT_FAILED、不正結果・identity 不一致を REMOTE_OPERATION_UNCONFIRMED、MISMATCHED を GIT_OPERATION_STATE_MISMATCH、WAITING の UNCONFIRMED を REMOTE_OPERATION_UNCONFIRMED、それ以外の WAITING を GIT_OPERATION_REPORT_FAILED、RECONCILED を成功とする。Rust の直接ライブラリ reconnect.rs:73-78,231-236 は journal_matches と external_confirmed の bool に集約し、旧結果構造や port を検査しない。通常 Runner は local.rs:213-245 の journal 一致・未確認 external 判定と runtime/execution.rs:105-119 の journal_is_idle を使用し、旧 Git 結果構造を受け取る呼出経路は固定 Rust ソース内に見つからなかった。
- requirements/05-local-runner.md:104、requirements/12-acceptance-scenarios.md:99 と固定 Rust ソースを照合: 要件の4 attempt、5秒間隔、失敗時の PAUSED、理由 Code、手動 retry と完了確認を確認。固定ソースと既存テストの読取による判定であり、テスト・実機・HTTP・リモート操作は実行していない。現作業ツリーには既存差分があるため、実装判断は git show／git grep で指定された固定コミットに限定した。

## Findings

- 報告（未検証）: 旧 cleanupFailure は失敗段階と observed=FAILED、safeState=PAUSED を summary に返す（84ab9b8:src/recovery/reconnect-reconcile-cleanup.ts:46-54）。通常 Rust Runner は内部で FailureStage を保持するが、installed_cleanup.rs:169-178 の failure record では stage 引数を捨て、paused_status は PAUSED、reasonCode、attempts のみを返す（f25d5bc:crates/awop-runner/src/recovery/installed_cleanup.rs:73-92）。
- 報告（未検証）: 旧 reconciler は remote observation の OBSERVED と Git reconciliation の RECONCILED を受け取って成功へ進める（84ab9b8:src/recovery/reconnect-reconcile.ts:628-650,652-698）。通常 Rust Runner の recovery は未確認 external が残る場合 ExternalUnconfirmed を返し（f25d5bc:crates/awop-runner/src/recovery/local.rs:213-245）、旧 aggregate observation／Git reconciliation result を受け取る経路は確認できなかった。

## Follow-up

- なし
