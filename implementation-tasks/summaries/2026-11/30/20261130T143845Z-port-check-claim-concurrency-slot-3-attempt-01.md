# port-check-claim-concurrency 実行Summary

- Task: port-check-claim-concurrency
- Worker: slot-3
- Attempt: ed38d313-9f0c-4d3d-a3af-0b4dc98279e5
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T14:38:45.175Z

## 実行結果

旧26d9455とRust 81a55d6のタスク受領API、実行用Lease、DB制約、既存テストを比較した。両版とも二重受領を防ぎ、期限到達だけでは新規受領を許さない。公開再送結果には、失効済みOutboxの扱いなどの差がある。

## 変更Path

- なし

## 検証

- git show / git grep / git ls-tree による指定2版の対象範囲の静的調査: 完了。実DBテストは実行していない。Gitは一時キャッシュ作成について警告したが、対象コミットと参照内容を取得できた。

## Findings

- 報告（未検証）: 対象は /api/runner/v1/tasks/claim のRECEIVEと実行用Leaseとした。コマンド配送の別のclaim期限とは区別する。
- 報告（未検証）: 同一タスクへの同時受領: 両版とも成功時はACCEPTED、taskStatusはIN_PROGRESS。異なるoperationIdの後続要求は通常、READY/QUEUED条件を満たさずREJECTED/TASK_NOT_RECEIVABLEとなる。ただし競合経路や別の制約によって拒否理由は変わり、Rustではシリアライズ競合の3回の再試行が尽きると503になる。旧版は src/control-server/task-assignment/cli-task-receipt-production.ts:1214, :1297 と claim-reservation/claim-reservation-transaction.ts:102, :444, :550, :703、Rustは crates/awop-control-plane/src/runner_task_receipt.rs:181, :288, :431 と claim_reservation.rs:146, :275 を参照。両Runnerがそれぞれ有効でも、両者のownerがタスクのassigneeである必要がある。
- 報告（未検証）: DB上の防止: 両版が共有する prisma/migrations/00000000000020_awop_06_02_claim_reservation_transaction/migration.sql:4, :11 の部分unique indexは、期限時刻に関係なくreleased_at IS NULLのClaimとLeaseをそれぞれproject/task当たり1件に制限する。双方がSerializable、受領境界ロック、Task/Queueの状態・version条件付き更新、原子的な受領行作成を使う。operationIdは prisma/migrations/00000000000001_awop_table_definitions/migration.sql:776 のproject単位unique indexでも保護される。
- 報告（未検証）: 同一キー再送: コミット後に同一内容・同一Runner/session・現世代で再送すると、両版の公開結果はDUPLICATE、元のexecutionId、taskStatus IN_PROGRESS。内容が異なればOPERATION_CONTENT_MISMATCH、世代が異なればOPERATION_STALE。旧版の readExistingOperation / operationMismatch / receive は src/control-server/task-assignment/cli-task-receipt-production.ts:410, :438, :1214、Rustの replay / receive / handle は crates/awop-control-plane/src/runner_task_receipt.rs:153, :288, :431。RustはOutboxがINVALIDATEDの場合もOPERATION_STALEとするが、旧版の公開再送読取はstatusを取得・確認していない。両版とも結果のIN_PROGRESSは再送時の現在のTask状態を読み直した表示ではない。
- 報告（未検証）: 同時の同一キー要求では旧版の内部 claimTaskInTransaction がロック後に再送を再確認し、既存結果に収束するが、公開CLI側にはその前に独立した適格性preflightがあるため、全競合順序でDUPLICATEになると断定できない。内部再送結果を受けた場合の公開変換はACCEPTEDを返す。根拠は cli-task-receipt-production.ts:1239, :1246, :1323 と claim-reservation-transaction.ts:417, :471。Rustは同一transactionのprojectロック後にreplayを確認し、競合時にreceive全体を再試行する（runner_task_receipt.rs:294, :314, :337, :442）。
- 報告（未検証）: ちょうどLease期限: 両版とも期限を有効期間の外と扱い、期限切れ処理はexpiresAt <= nowで対象にする。期限到達だけではClaim/Leaseは解放されず、READYへの復帰や別Runnerの新規RECEIVEは起こらない。失効処理後はTask/ExecutionをWAITINGにし、Runner再接続と停止確認を待つ。旧版は src/control-server/task-assignment/queue/queue-repository.ts:862, :986, :1057 と workflow/execution-validity.ts:374、Rustは crates/awop-control-plane/src/lease_expiry_worker.rs:45, :112, :168 を参照。旧版の期限切れLeaseを処理する実DBテストは tests/integration/awop-06-09-r4-safety-product-paths.test.ts:583 にあり、WAITINGと未解放のClaim/Leaseを確認するが、ちょうど期限での別Runner再取得を直接確認するテストではない。
- 報告（未検証）: 実DBテスト: 旧版 tests/integration/awop-06-03-same-task-concurrency.test.ts:669 は同一assignee・同一Runnerによる異なる操作の競合を、:741 は異なるユーザーの競合とassignee制約を、:909, :1052, :1067 は内部受領の同一キー再送・競合・応答喪失を確認する。2つの有効Runnerを同一assigneeとして公開APIから競合させる条件そのものはこれらでは確認できない。tests/integration/web-self-task-receipt.test.ts:207 はWebとCLIの競合を実DBで確認する。
- 報告（未検証）: Rust版の対象範囲では、上記3条件をRustのタスク受領公開API経由で直接検証する実DBテストは確認できなかった。crates/awop-control-plane/src/runner_task_receipt.rs:477 のテストは要求digestの単体テストであり、旧TSの実DBテストが同じコミットに残っていてもRust実装の検証にはならない。

## Follow-up

- 移植の回帰保証には、同一assigneeが所有する2つの有効Runnerによる公開API競合、同一operationIdの並行・応答喪失後再送、期限ちょうどの新規受領拒否と失効処理を、Rustの本番構成と専用PostgreSQLで検証することを提案する。
- 旧版とRustでINVALIDATED Outboxの再送結果を揃えるべきかは、正式要件との照合が必要。
