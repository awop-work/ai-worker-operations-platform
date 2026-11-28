# AWOP-09-22-C1 Rust 受付の競合確認

- Worker: coordinator
- Attempt: 隔離 PostgreSQL の複数接続試験
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-26T05:17:46Z

## 実行結果

合成の承認済み計画から同じ Task の受取を2接続で競合させ、Claim、Lease、Change Reservation、Outbox が各1件になることを確認した。接続をすべて閉じて開き直した後も、同じ操作の再送は元の Task・Queue の版番号と Lease 期限を返した。

## 変更Path

- なし。既存の初期計画テストを基にした合成試験で確認した。

## 検証

- 既存の Migration を適用した隔離 DB で成功。別 Task が同じファイル範囲に書き込み予約を要求した場合は拒否された。

## Findings

- 受付、予約、指示の保存は競合と再接続をまたいで一度だけ反映された。

## Follow-up

- Runner が受領してから停止・起動したケースは実行環境の結合検証で扱う。
