# AWOP-09-08-R2 Human Gate が参照する添付の保持

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T06:11:37Z

## 実行結果

添付の削除時と再起動後の照合で、同じ Project の Human Gate に保存された Evidence、差し戻しで要求された Evidence、再提出履歴を確認する。Evidence が `SUPERSEDED` になっても、参照が保持されている間は削除を拒否する。参照復活後も本体が一致すれば削除予定を解除し、先に本体が失われていた場合は復旧に必要な試行記録を残す。[対象 Ticket](../../../../09-interface-and-artifacts/tickets/AWOP-09-08-R2-pr89-durable-lifecycle-delete-reconcile.md)

## 変更 Path

- `crates/awop-control-plane/src/artifact_retention.rs`

## 検証

- 旧実装が確定済み Gate に参照が残る添付の削除試行を登録することを、専用 PostgreSQL で再現した。
- 修正後は、Gate の Evidence、再提出履歴、差し戻し条件に残る参照がある場合に削除を拒否した。正しい本体がある場合の予定解除と、本体不在時の試行記録の保持を確認した。単体139件と隔離 PostgreSQL 18件が成功した。
- C10 の既存 Linux 配布物とローカルの依存キャッシュも確認した。配布物はバイナリとマイグレーションを含み、依存ソースを含まない。固定ビルドに必要な `rustls 0.23.46` のソースは確認できなかった。

## 残る条件

すべての参照が解除された時刻を確定するため、参照を解除する側から保持処理にその事実を渡す経路が必要。現存する参照の照合結果だけでは過去の解除時刻を復元できない。
