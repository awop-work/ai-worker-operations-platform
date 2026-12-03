# AWOP-09-19-C11-D2 自動 Finalizer の Snapshot 照合

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T05:49:43Z

## 実行結果

自動 Commit を予約する前に、現在の変更内容、契約版、検証済み Impact を保存済み Snapshot と照合する。明示的な無効化、入力の欠落、照合不一致には旧版と同じ個別の公開エラーを返す。[対象 Ticket](../../../../09-interface-and-artifacts/tickets/AWOP-09-19-C11-D2-control-plane-finalizer.md)

## 変更 Path

- `crates/awop-control-plane/src/runner_finalizer_automatic.rs`
- `crates/awop-control-plane/src/runner_finalizer_automatic_test.rs`

## 検証

- 隔離 PostgreSQL で、古い契約版に対して修正前に一般エラーが返ることを確認した。修正後に公開エラーと状態の保持、正常な Commit → Push → Draft PR、同一操作の再送を確認した。
- ローカルのキャッシュ済み依存を使う検証で、単体139件、隔離 PostgreSQL 18件、HTTP 契約3件、Browser API の PostgreSQL 回帰1件が成功した。
