# test-audit-control-plane-batch-110 実行Summary

- Task: test-audit-control-plane-batch-110
- Worker: slot-2
- Attempt: 77b4a6f1-1c5d-4378-925b-fc55a940d0e7
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:29:14.400Z

## 実行結果

静的調査: 2ファイルに test 宣言15件、実行時登録15ケース。ループは登録ではなくケース内の複数入力。主要分類は A 14、U 1、B/C/D/E/F 各0。Aは確認範囲で同一境界・結果・故障を検出する代替を特定できなかった必須契約であり、全リポジトリに代替が存在しないことの証明ではない。実行状態と検出価値は重なり得る。特に1ケース内の対象Node検証にはD相当の検出不能なアサーションがあるが、ケース全体の主要分類はA。

## 変更Path

- なし

## 検証

- 静的閲覧のみ（テスト・コマンド未実行）: 15宣言・15登録ケースを確認。ケース内の入力ループと複数アサーションを区別。CI結果や実行時成功は未確認。

## Findings

- 報告（未検証）: 根拠: requirements/07-conflict-and-gates.md:138, :170-178、implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-03-C0-decision-result-persistence.md:42-58、AWOP-07-03-C0-R1-decision-persistence-trust-boundary.md:22-41、AWOP-07-03-C2-eligibility-contract-tests.md:30-44。以下パスは control-plane 相対。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision.test.ts:144 A — 5結果の定義・生成、Snapshot ID/hash、freezeを同一ケースで検証。対象結果 NO_CONFLICT、DEPENDENCY、WAITING_FOR_TURN、CONFIRMED_CONFLICT、NEEDS_HUMAN_DECISION。mapは5生成操作であって5テスト登録ではない。freezeは副次的実装詳細。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision.test.ts:177 A — reason空、releaseCondition空、evidence未定義の3入力について拒否とメッセージを確認。forはケース内。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision.test.ts:207 A — 空オブジェクトと空配列の evidence 2入力を拒否。forはケース内。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision.test.ts:231 A — DEPENDENCY、WAITING_FOR_TURN、CONFIRMED_CONFLICT の相手不在3入力、NO_CONFLICTに相手あり、CONFIRMED_CONFLICTの対象Nodeなしを拒否。5検証はいずれも1登録内。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision.test.ts:278 A — 別ProjectのSnapshot拒否と元入力hash再計算の一致を確認。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision.test.ts:304 U — validなDecisionのmock repository create結果からIDとSnapshot hashを確認するが、create mockは入力を無視して期待値を返すため、実際に渡した保存データの正しさは検証しない。tests/integration/awop-07-03-conflict-decision-persistence.test.ts:178は実DBで保存・読取を確認するものの境界が異なるためBと断定しない。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision.test.ts:351 A — 別Projectと不存在を同じnullにし、複合projectId/ID lookupを確認。mockなので実DBの隔離は証明しない。実DBの関連例はtests/integration/awop-07-03-conflict-decision-persistence.test.ts:192。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision.test.ts:433 A — Queue revision改変と旧hashのSnapshotをcreate前に拒否し、write・generation読取がゼロ。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision.test.ts:490 A — 保存レコードのSnapshot改変を読取時の永続化不変条件違反として拒否。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision.test.ts:541 A — 無関係Task、自Task、無関係Node、差替えactorの4拒否とtransaction未開始を確認。ただし無関係Node入力も自Taskを指定しており、src/control-server/persistence/conflict-decision-repository.ts:170-198の自Task拒否だけで同じエラーになるためNode bindingの欠落を検出できない（当該アサーションはD相当）。actorは同repository:242-245で参照検査より先に検証されるため別に検出可能。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision.test.ts:631 A — 要求generation 6/current 7を拒否し、writeゼロを確認。mockによるfence配線検証であり実Transactionの競合保証ではない。
- 報告（未検証）: tests/unit/awop-07-03-conflict-decision.test.ts:676 A — database例外とstored-record getter例外の2入力が公開用unavailableエラーに正規化される。forはケース内。
- 報告（未検証）: tests/unit/awop-07-03-conflict-eligibility-contract.test.ts:207 A — 保存Decisionから eligibility のstate/eligible/reasonCode/decisionResult、reason・releaseCondition・Snapshot ID/hashを確認。入力展開は NO_CONFLICT→ELIGIBLE/true、DEPENDENCYとWAITING_FOR_TURN→WAITING/false、CONFIRMED_CONFLICTとNEEDS_HUMAN_DECISION→BLOCKED/false。1登録内の5反復で、タイトルの「再判定しない」自体を呼出回数では直接検証していない。
- 報告（未検証）: tests/unit/awop-07-03-conflict-eligibility-contract.test.ts:261 A — mapVersionRevision=2、queueRevision=2、reservationRevision=2の3入力についてstale拒否、eligible=false、RECHECK_REQUIRED、reasonCode、再評価要求を確認。1登録内の反復。tests/unit/awop-07-03-conflict-decision-application.test.ts:450は下位application境界の参照revisionを確認するが、eligibilityへの写像を検証しないためBではない。
- 報告（未検証）: tests/unit/awop-07-03-conflict-eligibility-contract.test.ts:283 A — WAITING_RESUMEでreservationStatus=RELEASEDの場合、eligible=false、RECHECK_REQUIRED、RESERVATION_REQUIRED、再評価要求を確認。tests/unit/awop-07-03-conflict-decision-application.test.ts:475は下位application結果でありeligibility出力までは代替しない。
- 報告（未検証）: CI静的経路: .github/workflows/ci.yml:3-5,33-39 はPRおよび手動起動で npm run check、package.json:43-45,51-53 はビルド後のregular testを実行。tsconfig.control-plane-tests.json:69 は両対象を含み、scripts/quality/run-compiled-tests.ts:44-53,71-85,98-122 がcompiled .test.jsを発見してnode --testに渡す。scripts/quality/database-gate-test-paths.ts:11-13,126-151の除外対象はintegrationパスで、対象unitは除外されない。対象にはskip/環境条件なし。CIで実際に実行・成功したことは未検証。
- 報告（未検証）: 基準コミットは依頼記載の926772ffe2e8b13644de942190671860012db6c7。提供された開始時git statusの短縮HEADは926772fで一致するが、現時点のHEADや作業ツリーをコマンドで再確認していない。後続変更を示す証拠は観測していない。

## Follow-up

- なし
