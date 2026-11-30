# Backup Restoreの失敗通知確認

- 変更前の `restoreBackupGenerationManually` は不正な候補や破損したpayloadを検証時に例外で拒否していた。現行実装は同じ検証失敗で `REJECTED` を返し、Promiseが正常終了する。
- 現行の破損Snapshotテストを単独で実行し、`REJECTED` の正常返却を確認した（1件成功）。復元の副作用が始まらないことも確認している。
- retentionの呼び出し側は `REJECTED` をエラーへ変換している。直接Restoreを呼ぶ場合の失敗通知と、retentionの安全な分類の両方を維持する必要がある。
- 実DBは使用していない。
