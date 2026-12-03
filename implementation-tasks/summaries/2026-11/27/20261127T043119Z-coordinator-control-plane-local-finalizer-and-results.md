# Control Plane Rust の手動 Finalizer と Runner 結果受付

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-11-27T04:31:19Z

## 実行結果

操作一覧は97件中93件が実装済み、4件が部分対応。今回、Browser からの手動 Finalizer 開始と Runner の Finalizer 取得を実装済みとした。

- C6・C9。自動設定 OFF でも、Browser の1回の開始から Commit → Push → Draft PR を順に発行する。Commit の受理後に継続できなかった場合は復旧 Worker で再開する。取得時の直列化競合で503になった経路を修正した。[手動開始と取得](../../tickets/09-interface-and-artifacts/AWOP-09-19-C32-D0/20261127T042743Z-coordinator-rust-manual-finalizer-recovery.md)
- C3。承認済み指示の停止結果と計画見直しの成功通知を旧版と同じく受理し、結果の再送を1件に収束させる。[会話結果の記録](../../tickets/09-interface-and-artifacts/AWOP-09-21-C3/20261127T043119Z-coordinator-rust-conversation-finished-results.md)
- C5。Runner から届く添付を他のメッセージと同じく認証してからダイジェストを照合する。[添付の認証順](../../tickets/09-interface-and-artifacts/AWOP-09-09-R4/20261127T043016Z-coordinator-rust-artifact-authentication-order.md)

## 残作業

- C3 の会話結果配送・受付、C5 の Runner メッセージ、C6 の Runner 自動 Finalizer の計4操作は部分対応。仕様意図の確定・計画作成、Workflow 結果、設定別の自動 Finalizer に関する旧版照合が残る。
- C8 の添付本体の定期削除は、有効な参照がすべて解除された時刻を確認できる保存履歴が必要。保持判定、再参照による削除予定解除、復元は検証済み。[保持の検証](../../tickets/09-interface-and-artifacts/AWOP-09-08-R2/20261127T024516Z-coordinator-rust-retention-authoritative-clock.md) [復元の検証](../../tickets/10-deployment-and-quality/AWOP-10-03-R2/20261127T021952Z-coordinator-rust-local-backup-restore.md)
- C10 の最新 Linux amd64 配布物は、Cargo の固定依存 `rustls 0.23.46` がローカルに不足しているため未生成。ローカル試験には既存のコンパイル済み依存を使った。実 Runner／Web の結合、CI、VPS は移植後の工程。
