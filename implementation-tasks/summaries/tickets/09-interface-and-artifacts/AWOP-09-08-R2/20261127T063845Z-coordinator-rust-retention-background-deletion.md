# AWOP-09-08-R2 添付保持の定期処理

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T06:38:45Z

## 実行結果

保持 Worker が、保存済みの参照解除時刻と Task 終端時刻を確認して通常添付を削除予定にする。保持起点から90日かつ削除予定から30日が経過した場合に、最新の参照と試行時の版を再確認して本体を削除する。承認済み Contract、Human Gate、Task Impact、Map Edge から参照される添付を保持する。解除時刻の根拠がない過去の添付も保持する。[対象 Ticket](../../../../09-interface-and-artifacts/tickets/AWOP-09-08-R2-pr89-durable-lifecycle-delete-reconcile.md)

## 変更Path

- `crates/awop-control-plane/src/artifact_retention.rs`
- `README.md`

## 検証

固定 Cargo 依存でビルドした隔離 PostgreSQL 試験で、60日の削除予定、実体の削除、予定から30日未満の保持、新しい Evidence と古い参照履歴での保護を確認した。既存の再参照、暗号化添付の失敗・再試行、監査の3試験が通過した。
