# port-cp-ready-queue-order 実行Summary

- Task: port-cp-ready-queue-order
- Worker: slot-1
- Attempt: fc235834-b07d-4a48-abd1-0b54d44799e4
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T14:17:30.680Z

## 実行結果

旧26d9455のevaluateQueueは調査範囲内ではintegration testだけから呼ばれ、本番Runnerの読取・受取は別のqueue_sequence順を使う。81a55d6の対象2 SQLも同じ先頭選択を行う。receipt_conflict_snapshot.rsのqueue SQLは先頭選択ではなく、snapshot参照と対象Taskの最新Entry特定に使われる。

## 変更Path

- なし

## 検証

- git grep / git show at 26d9455 and 81a55d6: 指定範囲の履歴を読み取りで照合。テストは実行していない。

## Findings

- 報告（未検証）: 利用箇所: 26d9455のsrc/control-server/task-assignment/queue/queue-ordering.ts:154-168でcompareQueueOrderをsortTasksが使い、同:637-649のevaluateQueueがsortTasksを使う。指定されたsrc、tests、prisma、cratesの検索では、evaluateQueueの外部呼出しはtests/integration/awop-06-05-queue-ordering.test.ts:340、354、384のみで、本番からの呼出しは見つからない。
- 報告（未検証）: enqueued_at: evaluateQueueはenqueuedAtを第1キーとする（旧queue-ordering.ts:147-164）。一方、旧Runner読取・受取はenqueuedAtを取得せず、queueSequence、queueEntryId順の先頭を使う（旧cli-task-read-production.ts:525-528、591-595、cli-task-receipt-production.ts:966-969、999-1007）。81a55d6のrunner_task_read.rs:221-227とrunner_task_receipt.rs:223-235もenqueued_atを順序に使わない。別の旧本番Runtime admission読取はeligibleAtとgenerationで絞り、projectId、enqueuedAt、queueSequence、taskId順を使う（queue-repository-operations.ts:221-238、389）。したがって旧本番にも用途別の順序がある。
- 報告（未検証）: queue_sequence: evaluateQueueでは同時刻の第2キーで、入力内のsequence重複を拒否する（旧queue-ordering.ts:158-164、623-632）。旧Runner読取・受取および81a55d6の対応SQLでは第1キーで、QUEUEDのproject全体の先頭1件を選び、その後eligible_at等を判定する。先頭が未適格でも後続を選び直さない。旧integration test:294-328は同時enqueueのsequence一意性とrepository読取順を検証する。
- 報告（未検証）: task_id: evaluateQueueの第3キーはtaskId.localeCompareだが、evaluateQueue入力ではsequence重複が禁止されるため正常入力で同時刻・同sequenceの比較には到達しない。旧Runnerの順序および81a55d6の2 SQLはtask_idではなくqueue_entry_idを第2キーにする。runner_task_read.rs:239のtask_idは返却するTask一覧のcreated_at同値時の順序であり、queue優先順位ではない。
- 報告（未検証）: 先行依存: evaluateQueueは依存先がDONE以外なら待機、CANCELEDなら専用理由とし、依存解消時には既存enqueue時刻を保つ（旧queue-ordering.ts:357-375、554-567、旧integration test:331-361、380-390）。旧Runner読取は依存が全てDONEか確認し、受取は依存projectionをeligibilityに渡す（cli-task-read-production.ts:588-601、cli-task-receipt-production.ts:957-964、1014以降、1088）。81a55d6のreadとreceiptも依存先がDONE以外なら拒否する（runner_task_read.rs:224-227、269、runner_task_receipt.rs:240-242）。両Runner実装は依存判定より先にproject全体のqueue先頭を固定する。evaluateQueueの先行Taskによる順番待ちは直接競合するTaskに限定される（旧queue-ordering.ts:217-257、310-322）。
- 報告（未検証）: 手動hold: evaluateQueueはmanuallyHeldをMANUAL_HOLD待機とし、held Taskを後続の競合先行者から除外する（旧queue-ordering.ts:217-224、245-255、513-527）。旧repositoryのrequeueは既存EntryをREMOVEDにし、新時刻と最大sequence+1で末尾に追加する（queue-repository-operations.ts:769-790、821-843）。旧integration test:363-378はこの末尾再投入を検証するが、手動hold中の本番Runner読取は検証していない。81a55d6の指定3ファイルのqueue SQLにmanual hold列やholdを除外する条件はなく、readはTaskのWAITING状態を拒否し、receiptはREADYを要求する（runner_task_read.rs:250-270、runner_task_receipt.rs:231-235）。held EntryがQUEUEDのまま先頭に残る場合、これらのSQLは後続を選び直さない。ただしhold操作が実際にEntryをどう変更するかは指定3 SQLだけでは確定できない。
- 報告（未検証）: snapshot: 81a55d6のreceipt_conflict_snapshot.rs:73-75、87-95はproject内の全queue EntryのIDとversionをsnapshot参照に含め、順序を決めない。同:166-170は対象TaskのQUEUEDかつgeneration一致のEntryが、そのTaskの全Entry中で最大queue_sequenceかを確認してロックする。これはproject先頭を選ぶSQLではない。

## Follow-up

- なし
