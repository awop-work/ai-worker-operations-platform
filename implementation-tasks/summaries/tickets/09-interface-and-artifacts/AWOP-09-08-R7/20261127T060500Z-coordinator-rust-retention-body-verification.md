# AWOP-09-08-R7 Rust 版の削除予定解除と本体の照合

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T06:05:00Z

## 実行結果

添付の削除予定を解除する前に、保存済みの鍵で本体を復号し、容量とダイジェストを Metadata と照合する。削除再試行と Worker の参照復活処理にも同じ照合を使う。Volume が利用できない場合や本体が一致しない場合は削除予定の解除を拒否する。再試行時は `DELETE_FAILED` を維持し、翌日の再試行を記録する。[対象 Ticket](../../../../09-interface-and-artifacts/tickets/AWOP-09-08-R7-pr89-delete-failed-cancel-reconcile.md)

## 変更 Path

- `crates/awop-control-plane/src/artifact_retention.rs`

## 検証

- 同じ鍵で暗号化された別の本文を置き、修正前は削除予定を解除できることを専用 PostgreSQL で再現した。修正後は解除を拒否し、正しい本文での解除と監査記録を確認した。
- 削除再試行時の本文不一致、翌日の再試行記録、正しい本文の削除を確認した。キャッシュ済み依存を使った単体139件と隔離 PostgreSQL 18件が成功した。

## 残る条件

新規の自動削除を開始するには、Task、Human Gate、Decision、Release Evidence の有効参照がすべて解除されたことを確認できる記録が必要。既存の保持処理には、その時刻を供給する製品側の呼び出し元がない。
