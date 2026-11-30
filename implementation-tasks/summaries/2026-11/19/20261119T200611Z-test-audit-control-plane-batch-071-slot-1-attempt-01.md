# test-audit-control-plane-batch-071 実行Summary

- Task: test-audit-control-plane-batch-071
- Worker: slot-1
- Attempt: c5f69b27-bddf-473d-852e-d36b35e142e9
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T20:06:11.438Z

## 実行結果

静的調査の結果、対象は test 宣言14件、登録されるテストケースも14件。分類は A:13、U:1、B/C/D/E/F:0。ループはいずれもテスト内の複数検証であり、追加のテスト登録ではない。基準コミット 926772ffe2e8b13644de942190671860012db6c7 は依頼側の提示値で、現在の HEAD は独立確認していない。実行・ファイル変更・外部接続は行っていない。

## 変更Path

- なし

## 検証

- 静的読取: package.json、CI workflow、compiled-test runner・DB gate filter、対象テスト、関連 integration test、requirements、AWOP-03-08: 確認済み。テスト実行、CI履歴確認、HEAD の独立検証は未実施。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:3-5,33-39 の PR と手動実行の check は npm run check を呼ぶ。package.json:51-53、tsconfig.control-plane-tests.json:69、scripts/quality/run-compiled-tests.ts:44-60,81-85,98-125 により対象 unit ファイルはコンパイル・収集される。scripts/quality/database-gate-test-paths.ts:11-13,126-153 の除外は integration ファイルのみが対象。条件を満たせば14件が通常 CI に登録され、対象ファイルに skip 指定はない。ただし CI の実行結果自体は未確認。実行状況とテスト価値は別軸であり重なり得る。
- 報告（未検証）: tests/unit/awop-03-08-reapproval.test.ts:186 A — goal と scope は再承認対象、evidenceRefs のみは対象外であることと変更フィールドを検証。requirements/03-request-contract.md:189-203、implementation-tasks/03-request-contract/tickets/AWOP-03-08.md:24-34 に対応する分類境界。
- 報告（未検証）: tests/unit/awop-03-08-reapproval.test.ts:201 A — WAITING の operator/action、再計画・新 Execution ポリシー、旧 executionId の拒否、必須属性欠落、getter 非実行を検証。:231 のループは eventId, projectContext, requestId, contractRootId, contractVersionId, taskId, reason, waitingInfo, resumePolicy, requiresReplan, restoreGeneration, createdAt の12属性を同一ケース内で検査。旧 Execution 拒否部分だけは tests/integration/awop-03-08-reapproval.test.ts:343-369 に重複があるが、他の検証があるためケース全体は B としない。
- 報告（未検証）: tests/unit/awop-03-08-reapproval.test.ts:244 A — 永続 WAITING event port で一致行は REPLAY、各行属性相違は CONFLICT、追加 append は0回。:264 のループは projectId, subjectKind, subjectId, taskId, eventKind, outcome, payloadDigest, restoreGeneration, actorKind, actorId の10属性を個別に変更。Prisma transaction と audit port はモックであり実 DB の保証ではない。
- 報告（未検証）: tests/unit/awop-03-08-reapproval.test.ts:271 A — 再承認で immutable Version を追加し、active 2 Task の WAITING、完了 Task の除外、Request 状態、再計画と新 Execution をまとめて検証。ストアと Task reader は in-memory/mock、実 DB の原子性は検証しない。
- 報告（未検証）: tests/unit/awop-03-08-reapproval.test.ts:317 A — caller が空の affectedTaskIds を渡しても Task reader の2件が対象になり2イベントが発行されるサービス境界。tests/integration/awop-03-08-reapproval.test.ts:262 は API で caller 指定自体を拒否する別境界。テスト名に production とあるが reader はモック。
- 報告（未検証）: tests/unit/awop-03-08-reapproval.test.ts:348 U — 同一 expectedVersion の2要求で成功1・STALE1、コミット Version 2件・イベント1件を観察するが、勝敗はテスト内 statePort の手製 version 比較によって決まり、transactionRunner も模擬。実 DB の排他・ロールバック競合を検出する証拠はない。模擬状態下のサービスの伝播・副作用検証としての独自価値も他テストとの完全比較が不足しており、D や C と断定しない。
- 報告（未検証）: tests/unit/awop-03-08-reapproval.test.ts:427 A — 旧 Version に Requester approval がない場合 STALE、状態変更なし、Version 追記なしを確認。approval.findFirst は null を返すモック。
- 報告（未検証）: tests/unit/awop-03-08-reapproval.test.ts:467 A — caller の旧 Version が永続化済み current approved Version と異なる場合 STALE、状態変更・Version 追記なし。:427 の承認不存在とは別入力・故障境界。
- 報告（未検証）: tests/unit/awop-03-08-reapproval.test.ts:504 A — 同じ Version／event identity のサービス再送は EMITTED 後 REPLAY、WAITING 1件、Version 追加1件のみ。in-memory port であり永続 DB の冪等性は別途必要。
- 報告（未検証）: tests/unit/awop-03-08-reapproval.test.ts:538 A — 同じ event identity で createdAt を60秒進めた再送でも EMITTED→REPLAY、イベント1件。:504 と違い時刻変更による identity 不安定化を検出。
- 報告（未検証）: tests/unit/awop-03-08-reapproval.test.ts:578 A — contractVersionId と eventId を省略した再送は pending Version を再利用し、生成ID 1回、Version 追加1回、イベント EMITTED→REPLAY。時刻も60秒進める。
- 報告（未検証）: tests/unit/awop-03-08-reapproval.test.ts:622 A — Version ID を省略し caller event ID を変更しても同じ WAITING ID を再利用、REPLAY、Version と event が重複しない。tests/integration/awop-03-08-reapproval.test.ts:532-573 は実 API／DB の関連保証だが、同一 unit port 境界ではなく B の根拠にしない。
- 報告（未検証）: tests/unit/awop-03-08-reapproval.test.ts:662 A — 変更なしの Contract を NOT_REQUIRED として拒否、append しない。statePort の呼び出しは例外を投げる設定で防止。
- 報告（未検証）: tests/unit/awop-03-08-reapproval.test.ts:687 A — WAITING port の CONFLICT を EVENT_CONFLICT として上位へ伝播、publish 1回。トランザクションはモックであり、失敗時ロールバックはこのケースでは証明されない。
- 報告（未検証）: A は調査した関連テストでは同一の入力境界・観測結果・故障を全て代替するケースを確認できず、重要な契約や安全境界を保持すべきとの暫定評価。全 repository の意味的重複を完全に証明したものではない。B/E の具体的な同一境界の代替は確認できず、D/F に必要な実行不能・廃止の根拠も見つけていない。

## Follow-up

- なし
