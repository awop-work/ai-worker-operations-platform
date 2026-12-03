# AWOP-09-19-C11-D2 自動 Finalizer と Controller の排他

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T06:38:45Z

## 実行結果

自動 Finalizer の同時再送が Controller ロックをすぐに取得できないと、短い再試行の後に503になる経路があった。上限付きのロック待ちは別トランザクションで行い、次の試行で権限と Snapshot、操作の保存状況を最初から照合する。[対象 Ticket](../../../../09-interface-and-artifacts/tickets/AWOP-09-19-C11-D2-control-plane-finalizer.md)

## 変更Path

- `crates/awop-control-plane/src/db.rs`
- `crates/awop-control-plane/src/runner_finalizer_automatic.rs`
- `crates/awop-control-plane/src/runner_finalizer_automatic_test.rs`

## 検証

固定 Cargo 依存でビルドした隔離 PostgreSQL 試験で、Controller ロックを1.2秒間保持した状態から同一操作を同時配送した。両方が同じ操作 ID を返し、Commit を1件だけ予約した。入力拒否と、その後の Push・Draft PR の継続も通過した。
