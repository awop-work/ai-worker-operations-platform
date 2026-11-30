# test-audit-control-plane-batch-109 実行Summary

- Task: test-audit-control-plane-batch-109
- Worker: slot-1
- Attempt: 6bd63126-85a2-4de5-99bf-ad588ccfe0de
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:29:08.884Z

## 実行結果

静的調査: 2ファイル、test宣言17件、登録されるruntime test caseも17件。主分類はA 17、B/C/D/E/F/U 0。ループはtest内部の検証であり、追加のtest登録ではない。Aは調査した代替テストでは同じ入力・観測結果・障害を完全に置き換えるものを確認できなかったという判断であり、全Repositoryに同等テストがないことの証明ではない。テスト実行・外部接続・ファイル変更はしていない。

## 変更Path

- なし

## 検証

- 静的読取のみ: 対象2ファイル、CI設定、テスト選択器、関連要件・Ticket、近接テストを確認。テスト実行は禁止のため未実施。

## Findings

- 報告（未検証）: 共通根拠: specのrequirements/07-conflict-and-gates.md:122,172,178はRepository横断の意味競合と適用時の再確認を要求する。implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-02-C1-semantic-cross-repository-impact.md:19-38とAWOP-07-03-C1-stale-decision-apply.md:32-47も対象境界を明示する。
- 報告（未検証）: 実行経路: .github/workflows/ci.yml:17-39のPR・手動実行のcheckはnpm run checkを実行し、package.json:44-45,51-53経由でコンパイル済み通常テストを実行する。tsconfig.control-plane-tests.json:69が両ファイルを含み、scripts/quality/run-compiled-tests.ts:44-60,80-85,98-125が発見・実行する。DB gate除外はscripts/quality/database-gate-test-paths.ts:11-13,126-153でintegrationパスのみ対象。両ファイルにskip条件は見当たらない。ただし実際のCI実行・成功は未確認。実行状態と価値は別軸で重なり得るため、実行経路があること自体をAの根拠にしていない。
- 報告（未検証）: tests/unit/awop-07-02-semantic-impact.test.ts:76 A — 異なるRepositoryの同一API互換WRITE/WRITEをreviewとし、物理非競合・unknown false・空conflicts・対称性・詳細evidenceを検証。近いtests/unit/awop-07-02-semantic-impact-review.test.ts:102は同一Repositoryであり、Repository横断境界の代替ではない。
- 報告（未検証）: tests/unit/awop-07-02-semantic-impact.test.ts:100 A — 異なるRepositoryで同一APIのv1/v2を比較し、semantic conflict、1件、INCOMPATIBLE_CONTRACTを検証。
- 報告（未検証）: tests/unit/awop-07-02-semantic-impact.test.ts:111 A — Data Model、Feature、Use Caseの3 identityを比較し、Dataだけが競合、evidenceが3件になることを検証。個々のFeature/Use Caseのevidence内容までは検証しない。
- 報告（未検証）: tests/unit/awop-07-02-semantic-impact.test.ts:132 A — 別Repository・別API identityをNO_CONFLICT、evidence空、unknown falseとする独立対象境界を検証。
- 報告（未検証）: tests/unit/awop-07-02-semantic-impact.test.ts:147 A — 意味情報欠落とidentity欠落の2入力について各々review・unknown trueを検証する1 runtime test。
- 報告（未検証）: tests/unit/awop-07-02-semantic-impact.test.ts:165 A — 同一APIのREAD/WRITEはconflict・INCOMPATIBLE_CONTRACT・unknown false、繰り返しで同結果、結果とevidence配列がfreezeされることを検証。freezeは実装寄りだが主要な競合検出とは分離して評価する。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision-application.test.ts:253 A — WAITING_RESUMEで同一snapshotと現在のHELD Reservationを渡しallowed、eligible、reservation再確認済み、変更なしを検証。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision-application.test.ts:269 A — 初回queue/receiptでは自Task Reservationなしでもallowed・eligibleとなり、phaseが返ることを検証。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision-application.test.ts:283 A — mock transactionで同世代はallowed、世代+1はstale・再評価要求・RESTORE_GENERATION_CHANGED・変更referenceなしを検証。test内部ループのphaseはINITIAL_QUEUE_OR_RECEIPTとWAITING_RESUMEの2値、各々current/staleを実行するが登録は1件。実DBのatomicityは検証しない。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision-application.test.ts:340 A — callerがNO_CONFLICTを偽装しても永続CONFIRMED_CONFLICTを使い拒否し、callerがgenerationを偽装しても永続旧世代を使いstale拒否する2境界を検証。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision-application.test.ts:399 A — 初回phaseでも既存Reservationの状態を渡さない場合、RESERVATION_REQUIREDと再評価要求になることを検証。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision-application.test.ts:413 A — WAITING_RESUMEでReservation欠落時、RESERVATION_REQUIRED・再評価要求・RESERVATION_NOT_AVAILABLEを検証。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision-application.test.ts:430 A — WAITING_RESUMEでHELDだがrevision不一致のReservationを拒否し、同じ理由と再評価要求を検証。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision-application.test.ts:450 A — TASK、MAP_VERSION、QUEUE_ENTRY、CLAIM、RESERVATIONのrevisionをそれぞれ+1し、stale、再評価、CONFLICT_INPUT_CHANGED、該当kindを検証。5種類は1 test内のループで別登録ではない。fixture上5種類とも存在するが、存在しないkindはcontinueで飛ぶためその場合の検出はない。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision-application.test.ts:475 A — WAITING_RESUMEでsnapshot revisionが一致してもReservationがRELEASEDならRESERVATION_REQUIRED・再評価となることを検証。tests/unit/awop-07-03-conflict-eligibility-contract.test.ts:283はtransaction再読込後のeligibility投影を検証する別境界であり、この直接評価の完全代替とは断定しない。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision-application.test.ts:495 A — CONFIRMED_CONFLICTを明示的にrejected・eligible false・同code・再評価不要として返すことを検証。eligibility-contract.test.ts:207の結果マッピングは別の観測境界。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision-application.test.ts:514 A — Web receipt WAITING provenanceで正常例のmismatchなし、actor変更時START_COMMAND_MISMATCH、未回答DECISION_ANSWER_MISMATCH、unsafe stop SAFE_STOP_RESULT_MISMATCHを検証する1 test。ただしactor変更時にpayloadDigestを再計算していないため、actor単独の不一致を検出する証明ではなく、digest不一致でも同じ失敗が生じ得る。実DBや実際の認可経路はmockでは検証しない。
- 報告（未検証）: 基準commitは指定の926772ffe2e8b13644de942190671860012db6c7。開始時提供情報の短縮HEADは926772fで一致するが、この調査では現在HEADや作業ツリーとの差分を独立検証していない。

## Follow-up

- なし
