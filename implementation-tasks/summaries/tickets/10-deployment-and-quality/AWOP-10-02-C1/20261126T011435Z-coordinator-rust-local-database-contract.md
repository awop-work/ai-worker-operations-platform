# AWOP-10-02-C1 実行Summary

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T01:14:35Z

## 実行結果

Control Plane Rust 版の既存 DB 互換テストを移植専用 PostgreSQL 16 で実行した。旧スキーマを適用した合成 DB と、新規適用用・失敗注入用の空 DB を使用した。完了の判定はこのローカル検証に限る。

## 変更Path

- なし。既存の `tests/database_contract.rs` を使用した。

## 検証

- 旧スキーマの型とマイグレーション履歴、Controller の排他と既存セッションの世代・期限、空 DB への適用と再適用、途中失敗時の履歴確認の3件が成功した。
- 同じ隔離 DB 上の Automatic Initial Analysis の登録・再開テストも成功した。
