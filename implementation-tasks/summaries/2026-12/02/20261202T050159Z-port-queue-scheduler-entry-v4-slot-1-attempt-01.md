# port-queue-scheduler-entry-v4 実行Summary

- Task: port-queue-scheduler-entry-v4
- Worker: slot-1
- Attempt: 21a190b6-263d-4aca-a150-1f2a6904898f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T05:01:59.461Z

## 実行結果

旧 queue-scheduler.ts の実行 export と主な呼出経路を静的に照合した。旧版では公平 dispatch と待機復帰候補の自動選定は調査範囲内で試験からの呼出のみを確認した。通常起動の safety worker は別の claim 処理を使う。Rust の公平選択関数にも製品側の呼出元は見つからなかった。Safety 処理全体の Rust 側との対応は部分照合にとどまる。

## 変更Path

- なし

## 検証

- git show / git grep および指定された parity 記録の読み取り: 26d9455 と 81a55d6 の静的照合を実施。新規試験、DB、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: 観測：evaluateWaitingResumeScheduling（26d9455:src/control-server/task-assignment/queue/queue-scheduler.ts:69）は再開不可、別タスク実行中、空きの3状態を返し、強制停止しない。呼出元は queue-repository-operations.ts:305 と queue-repository.ts:1433。後者は明示的な resumeWaitingTask のトランザクション内で実行中タスクを調べてから再開するが、この repository メソッドの呼出は指定範囲では integration test の tests/integration/awop-06-08-resume-priority-execution.test.ts:1315 で確認した。
- 報告（未検証）: 観測：selectWaitingResumeCandidate（旧 queue-scheduler.ts:192）は再開可能な候補を待機日時、queueSequence、taskId、入力順で整列し、実行中なら選択を保留する。queue-repository-operations.ts:397、:409 は各 Project から待機候補を最大1件選び、READY より前に置いて公平選択へ渡す。実際の呼出では待機日時を渡し queueSequence は渡さない。対応する Rust の一般的な候補選定関数は特定できなかった。Rust の個別再開は crates/awop-control-plane/src/runner_task_receipt.rs:355 から runner_task_resume.rs:58 に入り、同ファイル:117 と receipt_waiting_admission.rs:100 で条件を確認するが、候補の同順序選定とは別の操作である。
- 報告（未検証）: 観測：selectFairProjectCandidates（旧 queue-scheduler.ts:308）は Project ID を整列し、Project 内順序を保って巡回し、最後の選択先を次の cursor とする。createFairProjectScheduler（同:402）は peek、commit、select、getCursor で状態を保持する。queue-repository-operations.ts:445 が peek し、queue-repository.ts:1199 で transaction 成功後に commit する。queue-repository.ts:1238 の dispatchNext への指定範囲内の呼出は integration/load test のみで、通常起動からの公平 dispatch は静的に確認できない。
- 報告（未検証）: 観測：Rust の対応する純粋関数 fair_project_selection は crates/awop-control-plane/src/assignment.rs:128 にあり、呼出元から整列済みの Project 順序を受け取る。同関数の指定 crates 内の呼出は assignment.rs:239、:250 のテストのみで、製品コードの呼出元は見つからなかった。状態を保持する wrapper も特定できなかった。既存実測 queue-admission-and-slots.md:33 では1,800条件中369条件で未整列入力の結果または cursor が異なり、旧版と同順に整列すると全条件が一致した。これは関数の比較であり製品経路の実測ではない。
- 報告（未検証）: 観測：createSafetyOperationQueue（旧 queue-scheduler.ts:588）は safety FIFO を先に取り、heavy は Project ごとに巡回する。重複 ID の同一性、safety の容量と再試行、peek/dequeue、restore、acknowledge を扱う（同:623、:649、:717、:732、:768）。FAIR_SCHEDULER_LANES（同:9）は外部の値参照を確認せず、HEAVY_OPERATION_KINDS（同:428）は同ファイル:508 の入力検証で使う。queue-repository.ts:792 が生成するが、同:1084 の repository 向け enqueueHeavyOperation は常に HEAVY_DURABILITY_UNAVAILABLE を返す。
- 報告（未検証）: 観測：旧通常起動は設定時に server-runtime-owner.ts:646、:669 で safety worker を生成する。worker は同:175 の claimSafetyOperations と同:187 の processClaimedSafetyOperation を呼び、dispatchNextSafetyOperation は呼ばない。したがって safety 処理自体は通常起動に接続される一方、同じ queue の公平 heavy dispatch が通常起動で動くとは言えない。Rust の admission 判定 assignment.rs:397 は claim_reservation.rs:137 と request_initial_plan_store.rs:249 から呼ばれるが、旧インメモリ queue の全機能と同一ではない。
- 報告（未検証）: 未解決：Rust の safety 優先、容量、再配送、重複処理を製品の入口から永続化まで全件照合していない。待機候補の自動選定と公平 cursor が実際に利用者へ及ぼす影響、および並行・再起動時の状態は静的な呼出元調査だけでは確定できない。これらは既存の公平選択実測とは区別して扱う必要がある。

## Follow-up

- なし
