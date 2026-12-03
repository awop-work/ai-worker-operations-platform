# review-queue-safety-consumers-dec03ai 実行Summary

- Task: review-queue-safety-consumers-dec03ai
- Worker: slot-2
- Attempt: a0cd078c-7e33-4fb8-9cb5-40c262087f8e
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T08:53:12.923Z

## 実行結果

旧26d9455とRust 81a55d6を照合した。通常起動のSafety Queueでは、完了済みの永続行は再取得対象から外れ、再度の永続acknowledgeも時刻・versionを更新しない。旧のメモリキュー容量はdequeue時に解放され、acknowledgeは処理中の識別情報を消す。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455^{commit} / 81a55d6^{commit}、git show、git grep: 指定された両コミットの対象ソースとテストを読み取り専用で照合した。テストは実行していない。
- 移行資料 waiting-release-queue-recovery.tsv と queue-receipt-counts.tsv の確認: 保存状態の比較資料を確認した。新たなDB操作は行っていない。

## Findings

- 報告（未検証）: 観測: 旧createSafetyOperationQueueのdequeueは対象IDを待機中の重複判定から外し、safetyUnitsを減らして容量を解放する。acknowledgeはdequeuedSafetyUnitsからIDを削除するだけで、同じIDへの2回目も戻り値なしで完了する。完了履歴をメモリに保持しないため、同じ操作を再投入すれば新規受付となり、再びdequeueすれば使用容量は0に戻る。根拠: 26d9455:src/control-server/task-assignment/queue/queue-scheduler.ts:623、:649、:756、:790。旧単体テストは2 unitsのdequeue後の使用容量0を確認しているが、acknowledgeの2回呼出し自体は確認していない（26d9455:tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts:81）。
- 報告（未検証）: 観測: 通常起動の直接の製品呼出経路はcreateSafetyQueueWorker → claimSafetyOperations → processClaimedSafetyOperationである。後者はin-flightを要求し、処理と永続acknowledgeを同一transactionで完了後、メモリをacknowledgeする。従って同じclaim済みオブジェクトの2回目のprocessClaimedSafetyOperationはin-flight条件を満たさずinvalidとなり、低レベルacknowledgeを2回呼ぶ場合とは区別が必要である。根拠: 26d9455:src/auth/server-runtime-owner.ts:165、:175、26d9455:src/control-server/task-assignment/queue/queue-repository.ts:1280、:1349。
- 報告（未検証）: 観測: 旧acknowledgeDurableSafetyは非Heartbeatについてcommand_outboxのproject_idとoperation_idが一致しSENTの行をACKNOWLEDGEDへ更新し、時刻とversionを設定する。既にACKNOWLEDGEDなら2回目は成功し、時刻とversionを変えない。Heartbeatはrunner_sessionsを元にした別経路で、永続acknowledgeは識別子を検証して戻り、処理後にプロセス内のacknowledgedHeartbeatsへversionを記録する。根拠: 26d9455:src/control-server/task-assignment/queue/queue-safety-persistence.ts:211、:530、26d9455:src/control-server/task-assignment/queue/queue-repository.ts:1371。
- 報告（未検証）: 観測: Rustの保存先はpublic.command_outbox。safety_outbox::acknowledgeは現在のrestore generation、project・operation・command ID、SAFETY laneとkindをロック時に照合し、SENTのみを更新する。一致行が既にACKNOWLEDGEDならtrueを返し、2回目の時刻・version更新はない。一致しない場合などはfalse。recoverはPENDING/SENTだけを選ぶため、完了行は次の通常バッチに戻らない。根拠: 81a55d6:crates/awop-control-plane/src/safety_outbox.rs:156、:196、:240。RustのSafetyKindにHeartbeatはないため、この永続関数をHeartbeatの移植先とは扱えない（同ファイル:9）。
- 報告（未検証）: 保存状態の資料: docs/migrations/rust/2026-11-30-parity/waiting-release-queue-recovery.tsv:2では、変更なしの停止通知が旧・RustともACKNOWLEDGED、RELEASED、リース版1となり、その後は両者とも処理済みとして同状態を保持する。Rustのテストコードも1行のACKNOWLEDGEDを確認し、次バッチ後のリース版が増えないことを検査している（81a55d6:crates/awop-control-plane/src/runner_result_safety.rs:560）。ただしこれは低レベルacknowledgeを直接2回呼ぶ試験ではない。queue-receipt-counts.tsv:91のACKNOWLEDGED行は受領時使用件数0の資料であり、メモリキュー容量とDB行の物理保存量を同一視できない。
- 報告（未検証）: 未解決: 既存資料から、同一操作の低レベルacknowledgeを両実装で直接2回実行した結果や、完了行の長期的なDB保存容量・削除条件は確認できない。提案: その保証が必要なら、同一行に対する2回のacknowledgeで戻り値、時刻、version、行数を比較し、保持期間は別途対象資料で確認する。

## Follow-up

- なし
