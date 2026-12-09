# AWOP-09-19-C11-D2 期限切れ割当と切替前の排出

- Worker: Coordinator
- Attempt: G1の切替前コマンドでFinalizerの状態を比較
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-05T12:42:22Z

## 実行結果

旧セッションを閉じ、旧Executionを失効させても、期限切れのFinalizer行が `CLAIMED` のまま残ると、切替前の排出が未完了になることを確認した。試験中の有効Lease、実行中Execution、その他の滞留件数は全て0だった。

旧版が保存した `SAFE_STOPPED / OPERATION_ID_MISMATCH` と同じ状態を合成データに設定した場合、排出は完了した。外部操作の結果不明を表す `SAFE_STOPPED / REMOTE_STATE_UNKNOWN` では排出が未完了だった。

## 変更Path

- 製品コードと配布設定の変更なし。

## 検証

- 既存のローカルPostgreSQLに専用DB1件を用意し、80件のMigrationと `finalizer_ci.sql@7eee6cf4` を適用した。
- `crates/awop-control-plane/src/bin/awop-db.rs@490ceb29:160–209` の `awop-db check-drain-local` を同じDBで4条件実行した。割当なしと `OPERATION_ID_MISMATCH` は終了コード0、期限切れの旧割当と `REMOTE_STATE_UNKNOWN` は終了コード1。試験終了後に専用DB、ロール、接続情報を削除した。

## Findings

- Stagingと本番の配布はこのコマンドが成功するまでサービス停止と切替へ進まない。期限切れの割当が残る問題は、次回配布の排出にも影響する。[旧版とRustの実DB比較](20261205T121837Z-coordinator-finalizer-reclaim-comparison.md)

## Follow-up

- 確認した事実に基づいて旧割当を処理する正規経路を確定する。外部操作結果が不明な状態の排出阻止は維持する。
