# AWOP-09-21-C14 会話結果の予約期限と再開

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T08:09:58Z

## 実行結果

会話の `/delivery` と `/results` が共有する永続化処理について、旧版の予約形式で保存された初期計画の再送を確認した。予約が有効な間は一時利用不可を返し、計画を作らない。予約期限切れの後は、同じ結果を適用して計画と指示を一度だけ保存する。その後の同一結果は重複として返す。[対象 Ticket](../../../../09-interface-and-artifacts/tickets/AWOP-09-21-C14-control-runner-conversation-delivery.md) [計画の再送照合](20261127T075844Z-coordinator-rust-plan-replay-identity.md)

## 変更Path

- `crates/awop-control-plane/src/request_initial_plan_store.rs` の既存回帰試験

## 検証

- migration 79件を適用した隔離 PostgreSQL 16 で、`stores_initial_graph_queue_and_conflict_in_one_transaction` が通過した。予約期間中の拒否と計画不在、期限後の再開、結果1件とダイジェストの保持を確認した。
