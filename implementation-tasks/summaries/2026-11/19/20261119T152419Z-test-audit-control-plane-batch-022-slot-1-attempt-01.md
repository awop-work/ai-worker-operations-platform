# test-audit-control-plane-batch-022 実行Summary

- Task: test-audit-control-plane-batch-022
- Worker: slot-1
- Attempt: 043ba02e-5fc2-41a8-be85-ad754efc92f1
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T15:24:19.154Z

## 実行結果

静的調査の結果、2ファイルに16のtest宣言箇所、実行時17ケースを確認。主分類はA 16、B 1、C/D/E/F/U 0。実行状態は価値と独立しており、06-03の10ケースは現在のCI設定ではDB有効状態で実行されない一方、06-04の7ケースは手動起動のworkflow DB gateに登録されている。テスト実行やファイル変更はしていない。

## 変更Path

- なし

## 検証

- 静的なファイル・設定調査のみ: 対象2ファイル、CI構成、コンパイル済みテスト発見・除外、代替unit test、関連要件を確認。契約に従いテストは実行していない。

## Findings

- 報告（未検証）: 判定基準: Aは対象境界の重要な振る舞いを検出するケースとして保持推奨。完全な重複の不存在を全テストについて証明したものではない。Bは具体的な代替テストと同一の入力・結果・故障を確認したもの。実行状況のD相当は主分類と重複して記載する。要件根拠はspec側 requirements/06-task-assignment.md:31-43,61-63（明示担当、再確認、二重受領防止、子Task単位）。
- 報告（未検証）: 06-03: tests/integration/awop-06-03-same-task-concurrency.test.ts:668 A — 同じ担当者の並行受領で成功1・失敗1、競合コード、5種類の永続行各1、担当・Task/Queue状態とversionを検証。DB境界の競合保証。
- 報告（未検証）: 06-03: tests/integration/awop-06-03-same-task-concurrency.test.ts:703 A — 担当外ユーザーをASSIGNEE_MISMATCHおよびtransactionのineligibleで拒否し、5種類の行がゼロであることを検証。
- 報告（未検証）: 06-03: tests/integration/awop-06-03-same-task-concurrency.test.ts:724 A — 担当変更前の古い選択と現在担当の選択を競合させ、DB backendの実際のロック待ち、現在担当の成功・旧担当の拒否、敗者の行不在、勝者の各行・関連・generation・versionを検証。
- 報告（未検証）: 06-03: tests/integration/awop-06-03-same-task-concurrency.test.ts:892 A — 同一operation replayの戻り値と永続行の一意性、outbox snapshot、およびpayload digest・execution ID・期待Task version変更時のreplay conflictを検証。eligibility呼出し数のassertionも含むが、それだけが目的ではない。
- 報告（未検証）: 06-03: tests/integration/awop-06-03-same-task-concurrency.test.ts:1036 A — changedPayload=false、生成名「a retry with an empty preflight replays after the first receipt commits」: preflight不在後に先行取引をcommitし、同じ結果への収束と各行1件を確認。
- 報告（未検証）: 06-03: tests/integration/awop-06-03-same-task-concurrency.test.ts:1036 A — changedPayload=true、生成名「a concurrent changed payload conflicts after the first receipt commits」: 同じ競合窓で変更payloadをreplay conflictとして拒否し各行1件を維持。展開パラメータは[false,true]、1宣言箇所から2ケース。
- 報告（未検証）: 06-03: tests/integration/awop-06-03-same-task-concurrency.test.ts:1050 A — commit後に応答が失われた障害を注入し、後続のTask/Queue version変更とlease更新を保持したまま元の結果を再取得、重複行なしを確認。
- 報告（未検証）: 06-03: tests/integration/awop-06-03-same-task-concurrency.test.ts:1133 B — 実DB fixtureは作るが対象取引はモック。内部ループのP2034、P2010/40001、P2010/40P01はversion conflict・3回、P2010/23505はpersistence error・1回を検証。代替はtests/unit/awop-06-03-claim-reservation-faults.test.ts:454-485で、同じclaimTaskInTransactionへのモックDB障害入力、同じエラー分類と試行回数を検証。4反復は独立登録ではなく1ケース。
- 報告（未検証）: 06-03: tests/integration/awop-06-03-same-task-concurrency.test.ts:1170 A — 同じ担当者の並行受領で敗者のclaim/lease/reservation/execution/outboxのIDそれぞれが存在しないことと、勝者分だけが残ることを検証。:668は総件数を検証するが敗者IDの不在までは直接検証しない。
- 報告（未検証）: 06-03: tests/integration/awop-06-03-same-task-concurrency.test.ts:1200 A — transaction開始後、最初のsnapshot対象読取前に担当とroleを変更し、現在担当・ASSIGNEE_MISMATCHとPERMISSION_DISABLED・受領行ゼロを確認。実際のロック待ち中の変更を検証するケースとは主張しない。
- 報告（未検証）: 06-04: tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:784 A — 明示的な2子Taskを各担当のRunnerで受領し、結果件数、5種類の永続行、claimと各資源の結合、Taskの担当・状態・versionを確認。
- 報告（未検証）: 06-04: tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:894 A — callbackが担当ありと投影していてもDB上未割当の子をASSIGNEE_REQUIREDで拒否し、行ゼロとTask未変更を確認。
- 報告（未検証）: 06-04: tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:947 A — DB上の担当がrequesterと異なるときASSIGNEE_MISMATCHと現在担当を返し、受領行がないことを確認。
- 報告（未検証）: 06-04: tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:986 A — 子間でcommand IDを衝突させ、一方だけ受領・他方rollback、失敗Task/Queueの未変更と1組の受領行を確認。
- 報告（未検証）: 06-04: tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:1050 A — 片方の依存未完了をDEPENDENCY_INCOMPLETEで拒否し、正常な兄弟の受領と失敗側Task未変更を確認。依存入力自体はcallback投影。
- 報告（未検証）: 06-04: tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:1103 A — 不在preflight後に先行子受領がcommitし、retryのeligibility readerがineligibleでも元のreceiptへ収束し重複行なし。
- 報告（未検証）: 06-04: tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:1190 A — 子受領後にpayload digestを変更して再送するとreplay conflict・rolledBackを返し、1組の行と元outbox digestを維持。
- 報告（未検証）: 登録数: 06-03は9宣言箇所・10登録ケース、06-04は7宣言箇所・7登録ケース。各fixture/入力生成やassertion内のループは新しいtest登録ではない。主分類のケース数はA 16、B 1、C 0、D 0、E 0、F 0、U 0。
- 報告（未検証）: CI実行状態: package.json:43-45,51-55とscripts/quality/run-compiled-tests.ts:44-60,98-125によりregular checkはcompiled testを発見し登録DB gateを除外。ci.yml:33-39ではRUN_DATABASE_INTEGRATION=0。06-03はCI gate登録が見当たらず、通常発見されても tests/integration/awop-06-03-same-task-concurrency.test.ts:27,653-660,668-672等の条件でskipされるため、10ケースすべてに『現行CIでDB有効実行されない』D相当の実行状態が重なる。ローカルの明示的なDB実行まで不可能とは言えない。
- 報告（未検証）: 06-04は.github/actions/run-workflow-database-gates/action.yml:75-80に登録され、ci.yml:158-195のworkflow_dispatch時workflow matrixから実行される。run-database-gate/action.yml:31-35はRUN_DATABASE_INTEGRATION=1を設定する。PR専用critical gateには登録されず、regular checkではdatabase-gate-test-paths.ts:4-9,109-124,141-153により除外される。実際のCI成功履歴は未確認。
- 報告（未検証）: 基準commit 926772ffe2e8b13644de942190671860012db6c7は依頼側提示値。HEADを独立検証するgitコマンドは利用できず、提示スナップショット以降の変更の有無は未検証。以前の監査分類は参照していない。

## Follow-up

- なし
