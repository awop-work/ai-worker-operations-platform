# AWOP-09-08-R2 削除試行中断後に参照が戻った添付の復旧

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T04:57:38Z

## 実行結果

削除試行の時刻を保存した後に処理が中断し、その後に有効な参照が戻ると、定期処理は添付を削除予定のまま残していた。定期処理の対象にこの状態を含め、Project と添付をロックしたトランザクション内で本体を読み、暗号認証・ハッシュ・容量が一致した場合に削除予定、試行時刻、保持起点を解除する。本体が欠落または不一致の場合は状態と試行記録を保持する。[B-04 の保持契約](../../../../../requirements/13-decisions.md#b-04-承認済み決定)

## 変更Path

- `crates/awop-control-plane/src/artifact_retention.rs`

## 検証

- 合成 PostgreSQL と暗号化した合成添付で、試行記録後の参照復帰を検証。正常な本体の復帰は `ATTACHED` となり、再試行しても解除監査は1件。欠落またはハッシュ不一致の場合は `PENDING_DELETION` と試行時刻が残った。
- 保存履歴が不明な添付、通常の参照復活、保持起点のリセットと翌日再試行の既存ケースも通過。既存の合成データが蓄積しても、この試験が所有するバッチから検証する。
- キャッシュ済み依存で Rust 139件、専用 PostgreSQL 15件、ライブラリ Clippy と整形が成功。

## Follow-up

既存の Evidence に直接の参照がないことだけでは、通常添付のすべての有効参照が解消した時刻を証明できない。定期削除への接続は、Task、Human Gate、Decision、Release Evidence の参照の有効性と解消時刻を記録できる範囲が確定してから行う。[保持起点の記録](20261127T024516Z-coordinator-rust-retention-authoritative-clock.md)
