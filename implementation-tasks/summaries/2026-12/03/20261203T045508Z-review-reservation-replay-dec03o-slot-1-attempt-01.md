# review-reservation-replay-dec03o 実行Summary

- Task: review-reservation-replay-dec03o
- Worker: slot-1
- Attempt: bc45886f-73d4-4594-b8d0-40c684b46d38
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T04:55:08.409Z

## 実行結果

固定版の製品入口、再送・予約判定、既存の保存後照合を対応付けた。通常再送と親予約の一部は既存結果で確認できたが、同一IDで変更した入力や不完全な保存行、古い予約の一部について、両版の製品入口からの実入力・保存結果の照合は確認できなかった。調査は読み取り専用で行った。

## 変更Path

- なし

## 検証

- 固定コミット 26d9455 / 81a55d6 のソースと既存 parity 記録の読取: 完了。テストや実装は実行していない。既測の待機186条件・資源上限は再試験していない。

## Findings

- 報告（未検証）: 1. 再送・入力照合: 旧製品入口は 26d9455 の src/control-server/task-assignment/cli-task-receipt-production.ts:1282、web-self-task-receipt.ts:151、task-group/child-task-receipt-transaction.ts:625。transaction.ts:373,417–484 は transaction-input.ts:157–186,205–261 で入力を準備し、保存済み受領を eligibility 判定より先に返す経路を持つ。replay.ts:235–283 は同一 operation ID の command、payload digest、期待版、関連行と予約内容を比較する。Rust の runner_task_receipt.rs:324–339 は製品入口で先に再送判定し、claim_reservation.rs:438–485 は保存行を SQL で比較して一致なら保存版・期限、不一致なら ReplayConflict を返す。既存結果 receipt-replays.tsv:2 は PENDING の同一要求が両版 HTTP 200 / DUPLICATE、保存状態も PENDING と記録する。一方同ファイル:3 の INVALIDATED は旧 DUPLICATE、Rust REJECTED / OPERATION_STALE という公開結果の差を記録しており、これは内部 replay.ts の INVALIDATED 判定とは別の製品入口での観測である。旧単体試験 tests/unit/awop-06-03-claim-reservation-faults.test.ts:410–426 は同一 operation ID で digest を変更して replay conflict、同:489–527 は不完全行や不正な結果版を persistence error とする。Rust の内部 SQL はこれらを ReplayConflict にまとめるが、実DBで同条件を両製品入口に渡した結果や保存状態は確認できていない。次の照合入力は、保存済み受領の同一IDで digest だけを変更する場合と、関連行欠落または result_task_version を不正にした場合。必要な観測は公開応答、内部エラー分類、既存行と新規行数である。
- 報告（未検証）: 2. 古い予約・親予約: 旧 admission.ts:263–286 は同一 Project・Repository の HELD/REVIEW を読み、WRITE を含む重複を親予約の例外がなければ拒否する。:291–319 は releasedAt がある予約を親例外から除外する。Rust claim_reservation.rs:334–368 は同じ状態の行を FOR UPDATE で読み、同様に重複を ReservationConflict とし、released_at がある行は親例外にしない。したがって状態が HELD のまま released_at が設定された重複 WRITE 行は、両コード上は古い行でも競合対象になる。旧DB試験 tests/integration/awop-06-02-claim-reservation-transaction.test.ts:465–490 は READ/READ の許可と WRITE を含む3組の拒否を検査するが、これだけでは released_at 付き HELD 行の両版実測を示さない。既存 closure.md:89–101 は旧保存行を使った親予約検索の7条件で両版が一致したと記録するが、HTTP受領完了は対象外。未照合として、HELD + released_at 非null の重複 WRITE、および COMMITTED 提案1件・親 RUNNING・子 READY の有効な親予約を製品入口から渡し、応答、Claim・Lease・予約・Execution・Outbox の行数とロールバックを確認する必要がある。

## Follow-up

- 上記の未照合入力について、指定固定版を用いた隔離DBでの両版製品入口比較と保存後観測を別途実施する。
