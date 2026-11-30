# test-audit-control-plane-batch-025 実行Summary

- Task: test-audit-control-plane-batch-025
- Worker: slot-3
- Attempt: 2958c0ae-c0d3-4549-983d-1bbfc2796e1e
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T15:29:00.851Z

## 実行結果

静的監査: 対象は静的な test 宣言10件、登録時の動的展開なし、実行時テストケース10件。一次分類は A=5、U=5、B=C=D=E=F=0。実行条件とテストの価値は別軸であり、通常チェックで除外されても PR の必須DBゲートで実行対象となる。基準コミットの実際のHEADとの一致は検証していない。

## 変更Path

- なし

## 検証

- 対象ファイル、package.json、CI workflow、DB gate actions、TAP validator、関連要件の静的閲覧: 完了。テスト実行・外部接続なし。
- src 内の .dispatchNext( の静的文字列検索: 直接呼び出しは見つからず。動的参照・別形式の呼び出しがないことは証明しない。

## Findings

- 報告（未検証）: 実行条件: package.json:43-45,52 は通常チェックでDBゲートを除外し、.github/workflows/ci.yml:41-87 は check 成功後の pull_request で対象ファイルを指定する。.github/actions/run-database-gate/action.yml:31-35,65-88 は opt-in、必要時リセット、テスト実行とTAP検査を指定し、.github/actions/setup-database-integration/action.yml:69-73,90-144 は対象ファイルの専用ローカルDB条件を満たす環境を用意する。.github/scripts/assert-node-test-tap.awk:15-20 は skip を失敗とする。workflow_dispatch の同じ critical gate は実行されず、対象の別ゲート収録は未確認。対象ファイル:21-40,525-536 により適切なDB設定がなければ各ケースが skip される。これを D とは分類しない。実際のCI成功・実行実績は未確認。
- 報告（未検証）: tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:539 — A — rejects concurrent service/project queue admission atomically: 2 Project 同時投入で成功1件、service limit と retryAt、永続 QUEUED 1件、receipt関連4表0件を確認。勝者 Project の2件目も project limit で拒否され行が作られないことを確認。実DB競合・上限の原子性を検出する。
- 報告（未検証）: tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:603 — A — admits one concurrent receipt and rolls the other back before receipt writes: 2 Project の同時受領で service claim limit、retryAt、5種類のreceipt行が各1件、勝者だけ Task IN_PROGRESS / Queue DEQUEUED、敗者は READY / QUEUED のままであることを確認する。実DB上の競合と敗者の状態保全が主眼。
- 報告（未検証）: tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:670 — A — replays a committed receipt after a PRESENT preflight without changing persisted state: 最初の実DBコミット後に同一要求を後の時刻で再送し、戻り値と5種類の全行、Task、Queueの状態が完全一致することを確認する。永続receiptの冪等性とlease等の不要更新防止を検出する。
- 報告（未検証）: tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:734 — A — fails closed when a Permission cancellation races receipt eligibility: PermissionのDB更新を並行させ、受領が INELIGIBLE、claimとoutboxが0であることを確認する。認可失効の実DB境界を検出する。ただし setImmediate は受領処理が特定の待機地点に到達したことを保証しないため、狙った競合インターリーブの決定性は未証明。readEligibility はテスト側の実装。
- 報告（未検証）: tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:828 — A — fails closed when a Conflict decision update races receipt eligibility: DB上の NO_CONFLICT を CONFIRMED_CONFLICT に並行更新し、INELIGIBLE と claim/outbox 不在を確認する。競合判断の失効を検出するが、setImmediate によるインターリーブ保証はなく、eligibility reader と conflict recheck はテスト seam である。
- 報告（未検証）: tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:924 — U — dispatches persisted tasks through fair scheduling after all safety ingress: 6種のSafety投入、再生成repository・初回handoff失敗から再配送、全Safety先行、2 Project間の交互選択とProject内FIFO、全Queue行のdequeue状態を確認する。requirements/06-task-assignment.md:102 は公平性と安全処理を要求するが、requirements/13-decisions.md:143-145 は分離常駐Workerを定め、対象は汎用 dispatchNext における厳密な全Safety先行を検証する。現行production経路とこの厳密順序の必要性を確定できず、A/F等の判断を保留する。
- 報告（未検証）: tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:1113 — U — hands a fair task to the authoritative receipt claim in one transaction: dispatchNext handler 内で同一transactionの claim を呼び、Task・Queueとreceipt5表の成功状態を確認する。原子境界として価値がある一方、静的検索では src 内に直接の .dispatchNext( 呼び出しを確認できず、動的参照・production compositionまで含む現行経路の必要性は未確定。
- 報告（未検証）: tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:1183 — U — rolls back the QueueEntry and Task when the atomic claim handoff handler fails: claim 成功後handlerが例外を投げるとTask READY、Queue QUEUED・dequeuedAt null、receipt5表すべて0になることを確認する。実DBのrollbackを検出するが、同じ dispatchNext handoff の現行production到達性が未確認のため A/Fを断定しない。
- 報告（未検証）: tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:1245 — U — admits and recovers a PAUSED Runner heartbeat without an Execution: Execution/outboxなしのheartbeat受付、handoff失敗後の再配送、後続heavy dispatch、session CONNECTED・heartbeat時刻・versionを確認する。重要な回復境界だが、この汎用 dispatchNext 経由の経路と分離Workerの現行関係が未確定。
- 報告（未検証）: tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:1320 — U — restores a durable QueueEntry when the dispatch handler fails before receipt: handler例外後 QUEUED・version 0・dequeuedAt null、次回成功後 DEQUEUED・version 1・時刻設定を確認する。回復テストとして有意義だが、同dispatchNext経路の現行production到達性が未確認。1183と異なりclaim後rollbackではなくclaim前失敗からの再試行を確認するため、同一境界の重複とは扱わない。
- 報告（未検証）: 動的登録はない。:84,162,276,647,970,975,1003,1041,1094等のループはfixture生成または単一test内の操作・複数assertionであり新しいケースを登録しない。:994-1001 の内部操作パラメータは HEARTBEAT、CANCEL、LEASE_EXPIRY、SAFE_STOP、EXECUTION_RESULT、EXECUTION_REPORT。公平性ケースのTask候補は Project 1 の sequence 10/20 と Project 2 の sequence 10。
- 報告（未検証）: A分類は記載の実DB境界・故障モードの保持を推奨する判断であり、全repositoryに同等ケースが存在しないという完全証明ではない。B/Eに必要な同一入力境界・観測結果・故障を備える代替テストは特定していない。Fは動的参照や互換性の確認が不足するため付けない。後続変更を示す証拠は確認していないが、実HEADと指定 baseline 926772ffe2e8b13644de942190671860012db6c7 の一致は未検証。

## Follow-up

- Uの5件について、dispatchNext の動的参照・production composition・後方互換性と B-09 Revision 1 における厳密順序の要否を確認する。
- 認可・Conflict競合テストの狙ったインターリーブを保証する同期点の有無を別途検討する。
