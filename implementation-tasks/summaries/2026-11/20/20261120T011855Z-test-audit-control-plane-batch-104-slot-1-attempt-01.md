# test-audit-control-plane-batch-104 実行Summary

- Task: test-audit-control-plane-batch-104
- Worker: slot-1
- Attempt: ffe3409e-8034-45fc-a5ec-b875a01f670f
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:18:55.021Z

## 実行結果

静的調査: 17宣言・通常17登録ケース（06-03: 14、06-04: 3）。主分類はA 11、C 3、U 3、B/D/E/F 0。ループは各test内で実行される反復であり、独立登録ではない。Aは対象範囲で確認した固有の重要検出としての暫定判断で、全Repository中に同等代替がないことの証明ではない。実行状況と検出価値は別軸であり重なりうる。

## 変更Path

- なし

## 検証

- 静的読取のみ（テスト実行なし）: 対象2ファイル全文、CI・package・テスト発見と除外条件、関連要件と正式Ticketを確認。CI実行成功や実DB保証は検証していない。

## Findings

- 報告（未検証）: 根拠: specのrequirements/06-task-assignment.md:33-47,63-69は重複防止、認可再確認、atomic拒否、子Task独立受領を要求。specのimplementation-tasks/06-task-assignment/tickets/AWOP-06-03-R3-pr91-operation-replay-race.md:25-33,47-56はABSENT後・retry後のreplay収束とpayload差異拒否を要求。AWOP-06-04-C0-group-reservation-transaction.md:13-21,32-37は子単位の認可とrollbackを要求。
- 報告（未検証）: tests/unit/awop-06-03-claim-reservation-faults.test.ts:239 C — preflight後Eligibility前に複数transaction-readがあることと同一transaction objectを検査するが、query内容や実際のDB lockは検査しない。順序に依存するmock詳細であり、名前どおりのlockの存在を保証しない。
- 報告（未検証）: tests/unit/awop-06-03-claim-reservation-faults.test.ts:284 A — preflight ABSENT後のtransaction readで発見したreplayのoperation/executionを返し、Eligibilityを呼ばない。競合受領のreplay収束境界。
- 報告（未検証）: tests/unit/awop-06-03-claim-reservation-faults.test.ts:306 A — ABSENT後に既存receiptが現れpayload digestが異なる場合、Eligibility errorよりREPLAY_CONFLICTを優先。6回以上のreadという追加assertは内部順序に脆い。
- 報告（未検証）: tests/unit/awop-06-03-claim-reservation-faults.test.ts:331 C — replay不在時に注入Eligibility readerの同一Error objectが伝播することを検査。error identityは外部契約として示されておらず、内部doubleに密着。
- 報告（未検証）: tests/unit/awop-06-03-claim-reservation-faults.test.ts:350 A — P2034の最初のtransaction失敗後、次transactionのreplayをEligibilityなしで返し、2回試行するrecoveryを検出。
- 報告（未検証）: tests/unit/awop-06-03-claim-reservation-faults.test.ts:384 A — preflight既存replayについて、claim/lease/reservation/execution/command/operation ID、task/queue version、expiryの復元とEligibility非呼出しを検査。
- 報告（未検証）: tests/unit/awop-06-03-claim-reservation-faults.test.ts:410 A — preflight既存replayのpayload digest変更がREPLAY_CONFLICTになることを検査。:306はABSENT後の異なるrace境界であり、同一代替とは扱わない。
- 報告（未検証）: tests/unit/awop-06-03-claim-reservation-faults.test.ts:430 A — 同一replayでexpected Task versionのみ変更した場合のREPLAY_CONFLICTを検査。payload変更とは異なるbinding境界。
- 報告（未検証）: tests/unit/awop-06-03-claim-reservation-faults.test.ts:454 A — 1登録ケース内でP2034、P2010/meta 40001、P2010/meta 40P01の3入力を順に検査し、各3試行後VERSION_CONFLICTを要求。途中失敗時は残りの反復は実行されない。
- 報告（未検証）: tests/unit/awop-06-03-claim-reservation-faults.test.ts:469 A — 1登録ケース内でP2010/meta 23505、P2028、通常Errorの3入力を順に検査し、再試行1回、PERSISTENCE、内部message非露出を要求。
- 報告（未検証）: tests/unit/awop-06-03-claim-reservation-faults.test.ts:489 U — INVALIDATED replayの6つの欠損列ごとにPERSISTENCE優先とEligibility非呼出しを検査。列はexecution_claim_id、claim_runner_id、lease_id、reservation_repository_id、expected_task_version、expected_queue_version。破損行判定の重要性はあるが各軸の固有性・安定代替は未確認。1登録・6反復。
- 報告（未検証）: tests/unit/awop-06-03-claim-reservation-faults.test.ts:507 A — INVALIDATED replayのREPLAY_CONFLICTを検査し、project_id getterが読まれないことも要求。前者は失効receiptを再利用しない重要な検出、後者は内部評価順の詳細。
- 報告（未検証）: tests/unit/awop-06-03-claim-reservation-faults.test.ts:520 U — result_task_version、result_queue_versionの各-1でPERSISTENCEを検査する1登録・2反復。破損データ検出だが、他テストとの差と各軸の必要性は未確認。
- 報告（未検証）: tests/unit/awop-06-03-claim-reservation-faults.test.ts:533 C — execution_runner_id不一致でREPLAY_CONFLICTをassertする一方、claim_id getterの読取回数1回を要求し、後続identity比較の評価順を固定する。外部契約としてその順序の必要性は未確認。
- 報告（未検証）: tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:556 A — Viewerかつpermission無効への変更後、子がINELIGIBLEで理由を持ち、claim/lease/reservation/execution/outboxが0。認可再判定・無副作用。
- 報告（未検証）: tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:596 A — 2子の後者のexecution作成失敗でRECEIVED/REJECTED、先行子の5種類の記録を各1件維持、後者task/queue状態・version復元、失敗codeとassigneeを確認。mock savepointであり実DB atomicity自体の証明ではない。
- 報告（未検証）: tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:641 U — outbox identity conflictを注入しreservation conflict、rolledBack=true、5種類の記録が0と検査。結果とrollbackは有意だが同一fault・同一境界の代替や固有性を十分確認できていない。名前のdurableは実DB利用を意味せずハーネス注入。
- 報告（未検証）: 登録拡張: test登録を生成する外側ループやtest.eachは両ファイルにない。:454/:469/:489/:520のループはそれぞれ3/3/6/2入力を1ケース内で順次実行する。合計14反復を含み、全反復完走なら個別入力観点は27（残り13単独ケース＋14反復）だがNode test登録は17。
- 報告（未検証）: CI静的経路: .github/workflows/ci.yml:17-39のPR/workflow_dispatch共通checkはRUN_DATABASE_INTEGRATION=0でnpm run check。package.json:43-45,51-55、tsconfig.control-plane-tests.json:69、scripts/quality/run-compiled-tests.ts:44-60,71-122よりunit awop-*.test.tsをcompile・発見・実行する設計。scripts/quality/database-gate-test-paths.ts:11-13,126-153の除外はintegrationパスのみ。対象ファイルにskipや環境条件はない。実行結果は未確認であり、Dの根拠はない。
- 報告（未検証）: 基準HEAD 926772ffe2e8b13644de942190671860012db6c7は依頼側提示値。現在のHEADや作業差分はこの環境で検証していないため、一致を主張しない。

## Follow-up

- Uの3件およびAの重複可能性について、同一入力・観測結果・faultを満たす他テストを追加照合する。Cの削減前に内部順序そのものに正式な契約上の根拠がないことを確認する。
- 統合側で現在のHEADと作業差分が基準snapshotに一致するか確認する。
