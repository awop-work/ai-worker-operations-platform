# review-queue-wait-release-dec03m 実行Summary

- Task: review-queue-wait-release-dec03m
- Worker: slot-2
- Attempt: f33961de-ecf8-4eb1-a452-912a16854e07
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T01:58:46.165Z

## 実行結果

固定版の安全停止結果受信、待機Lease解除、Safety Queue再処理を静的に照合し、受信後にReservationまたはwaitingInfoが不正になった場合の再試行差を確認した。既存の186条件は別タスク受領の比較として除外した。全入力・競合経路の実DB観測は完了していない。

## 変更Path

- なし

## 検証

- git show / git grep（26d9455、81a55d6）および既存parity資料の参照: 固定コミットのソース、SQL、既存試験を静的に確認。テストやDB操作は実行していない。Gitは一時キャッシュを作成できない警告を出したが、参照結果は取得できた。

## Findings

- 報告（未検証）: 【waiting-lease-release.ts：再試行差】正常なWAITING安全停止Resultが保存・キュー投入された後、処理前に対象ClaimのHELD/REVIEW Reservationが消失する、またはTaskのwaitingInfoが不正になる入力では、旧版はそれぞれINVARIANTを送出する（26d9455:src/control-server/task-assignment/queue/waiting-lease-release.ts:382,445）。旧Safety処理はSTALEだけを握りつぶし（queue-repository.ts:701）、それ以外はトランザクションを失敗させ、キュー項目を復元する（同:1132,1172,1221）。Rust版はReservationをJOIN内のEXISTSで確認し、該当行なしならOk、waitingInfo不正もOkとして解除せず、同じトランザクションでSafety項目をACKNOWLEDGEDにする（81a55d6:crates/awop-control-plane/src/runner_result_safety.rs:196,217,226,229,302）。したがって復旧後の再試行機会が異なる。旧Result受信入口はsrc/control-server/runner-transport/task-transport.ts:2919,2933、Rustはcrates/awop-control-plane/src/runner_task_stop_results.rs:299,317,335。提案は、この受信後の状態変化を実DBで再現し、旧版の再試行とRustのACK後のLease状態を確認すること。既存旧単体試験は不正な所有関係や証拠で書き込まないことを検査する（tests/unit/awop-06-06-waiting-lease-release.test.ts:555,642）。Rustの既存DB試験はロック中の保留、正常解除、再送、古いLease versionでのACKを検査するが、対象ケースは確認できない（runner_result_safety.rs:387,534,560,586）。
- 報告（未検証）: 【waiting-lease-release-policy.ts：観測範囲】旧parseWaitingSafeStopAcknowledgementはstatus・signal・reasonの閉じた3項目を検査し（26d9455:src/control-server/task-assignment/queue/waiting-lease-release-policy.ts:285）、Rustの製品受信側stop_summaryも同じ値集合と3項目を検査する（81a55d6:crates/awop-control-plane/src/runner_task_stop_results.rs:31）。旧evaluateWaitingLeaseRelease、countHeavyExecutionSlots、evaluateHeavyExecutionSlotは固定版src内に直接の製品呼出がなく、再exportと試験での利用が確認できる（queue-ordering.ts:657、tests/unit/awop-06-06-waiting-lease-release.test.ts:431,462,468、既存source-symbol-uses.tsv:3353,3355,3356）。一方evaluateWaitingTaskReceiptはclaim-reservation-admission.ts:511から呼ばれ、その責任者判定の186条件は既存waiting-other-task-and-queue-tests.mdで比較済み。製品入口を通る異常なstop別名の優先順位、閉じたproofの各不正入力とRustのHTTP結果の個別照合は未完了。旧試験は不正proofと停止未完了を検査し（tests/unit/awop-06-06-waiting-lease-release.test.ts:414,431）、Rust試験はstop_summaryの不正例を検査する（runner_task_stop_results.rs:372,405）。

## Follow-up

- 受信後にReservation消失またはwaitingInfo不正となる同一状態を専用試験DBで両版に与え、Safety Queue状態、Lease、復旧後の再処理結果を観測する。
- 対象なし・新旧ExecutionやLease・競合更新・再送について、直接解除とSafety経由を分け、両版のHTTP結果、Queue状態、DB保存状態を同一入力で観測する。旧bridgeはTaskなし／非WAITINGでnull（waiting-lease-release.ts:589）、Rustの非同期処理は対応行なしでOk後にACKする（runner_result_safety.rs:226,302）が、受信入口全体の同値性は未確認。
