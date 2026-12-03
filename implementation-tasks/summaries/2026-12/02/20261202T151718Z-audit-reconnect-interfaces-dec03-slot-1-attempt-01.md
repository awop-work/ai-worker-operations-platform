# audit-reconnect-interfaces-dec03 実行Summary

- Task: audit-reconnect-interfaces-dec03
- Worker: slot-1
- Attempt: c1f60dbf-1002-4633-98ca-0176835426e5
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T15:17:18.152Z

## 実行結果

固定版の旧入力検査、再接続操作、Rustのライブラリ判定と通常再開経路を部分的に照合した。全公開関数と呼出元の同等境界、永続化・再送・cleanupの全分岐を判定するには追加確認が必要。

## 変更Path

- なし

## 検証

- git show 84ab9b8:src/recovery/reconnect-reconcile-input.ts: 旧入力検査を確認。isPlainRecord、isObject、readOwn、hasOnlyFieldsはJavaScriptのオブジェクト形状・プロパティ検査（62–114行）。isTransportPort、isTaskIngressPort、isWaitingStatePort、isFinalizerGate、isExecutionResumePort、isFreshStatePortは注入依存の形状検査（116–177行）。parseFreshStateObservationはEMPTY／ACTIVEのみを受理（179–190行）。parseSafeSessionId、parseSafeTaskId、parseSafeRunnerId、parseSafeExecutionId、parseSafeRestoreGeneration、parseSafeOpaqueIdは各値を検査（192–238行）。parseReconnectRequestは任意フィールドとcanceledを検査し、parseSessionは接続結果を検査する（240–295行）。これらの各呼出元とRustでの同等境界の網羅的な対応は未確定。
- git show 84ab9b8:src/recovery/reconnect-reconcile.ts: reconnectは受領とFinalizerを閉じて接続し、reconcileは現在のSessionを使う（966–1029行）。両者の共通処理は空Checkpointでfresh-stateを確認し、既存Checkpointではidentity、Worktree、停止、Git、Journal、外部観測、Git照合、実行承認を経てRESUMEDと候補を返す（250–421行）。retryCancelCleanup、confirmCancelCleanup、getCancelCleanupState、setAvailability、acceptResultは別公開操作（1031–1152行）。各操作の例外・永続化とRust通常経路の完全な対応は未確定。
- git show f25d5bc:crates/awop-runner/src/recovery/reconnect.rs: 公開reconcileは注入されたObservationsを使い、Idle、Waiting、CleanupCanceled、Resumeを返す（31–79、150–160行）。空CheckpointはIdle、既存Checkpointは識別子・binding・停止・Git・Journal・外部操作・新Executionを順に検査する（169–246行）。このライブラリ関数単体は旧reconnectの接続、WAITING保存、再送やcleanup実行を行うものとは判定できない。
- git show f25d5bc:crates/awop-runner/src/recovery/local.rs; git show f25d5bc:crates/awop-runner/src/runtime/task_cli.rs: 通常再開はローカルCheckpointとJournalから旧実行・bindingを特定し（recovery/local.rs:44–168）、Journalと未確認外部操作を検査する（同:213–245）。task_cli.rs:320–405は再開要求の前後に検査し、承認された新Executionを確認後、文書を保存してCheckpointを退役させる。通常起動の全分岐と通知再送の呼出元は未網羅。
- git show f25d5bc:crates/awop-runner/src/recovery/cancel_cleanup.rs: ライブラリのCancelCleanupは注入Portで停止・破棄対象記録を行い、最大4回、間隔5秒。失敗後は明示retry、完了後はconfirmとset_availableを必要とする（3–5、42–64、77–94、122–217行）。通常経路の永続化と操作ごとの戻り値対応は追加確認が必要。
- git show 84ab9b8:tests/unit/awop-05-09-reconnect-reconcile.test.ts; 移植台帳のrunner-recovery-and-worker-events.mdとclosure.mdを確認: 旧試験にはfresh-state、Session・Execution、Worktree、Journal、外部観測、取消cleanupの各ケースがある（167–1039行）。既存台帳は旧84ab9b8とRust f25d5bcの局所比較を記録している。新たな試験、再ビルド、外部接続は行っていない。

## Findings

- なし

## Follow-up

- reconnect-reconcile-input.tsの全公開関数について呼出元を追い、Rust通常経路のデシリアライズ・認証済み状態・型付き依存と、ライブラリ公開境界をそれぞれ対応付ける必要がある。特に追加キー、accessor／prototype、異常なSession ID、各IDとgenerationの具体入力を残す。
- reconnect-reconcile.tsの全公開操作について、旧試験の具体入力ごとに戻り値、WAITING保存失敗、結果受理、通知再送、cleanupの状態と永続化を追い、Rust通常経路と公開ライブラリの対応を完了する必要がある。
- 既存台帳で確認済みの差はfindingsに再掲していない。未確認部分があるため、新たな差がないとは結論できない。
