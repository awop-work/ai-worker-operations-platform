# AWOP-10-03-R6 定期バックアップと成功世代保持の接続

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T09:35:40Z

## 実行結果

旧版 `26d945574c212d03804845a25b5774eaf7e9a23f` にある定期取得と成功世代の削除をまとめる処理は、Rust の実行入口に対応が見つからない。[対象 Ticket](../../../../10-deployment-and-quality/tickets/AWOP-10-03-R6-b04-r2-backup-cadence-retention.md) [要件 §17](../../../../../requirements/10-deployment-and-quality.md)

## 変更Path

なし。

## 検証

旧版 `src/control-server/backup/backup-retention.ts` の `runScheduledBackupRetention` と呼び出し元、Rust `crates/awop-control-plane/src/backup.rs` の `is_backup_due`・`plan_retention` の利用箇所、`awop-db` のコマンドとサービス起動時の Worker を照合した。Rust 版の手動取得・復元は先行の隔離 DB 検証で成功している。[手動取得と復元](../AWOP-10-03-R2/20261127T021952Z-coordinator-rust-local-backup-restore.md)

## Findings

Rust の保持判定にはテストがあるが、12時間ごとの取得と、6件目の成功後だけ最古の世代を削除する処理をつなぐ呼び出し元がない。固定旧版の定期処理はソースとテストに存在し、常駐サービスからの呼び出しは確認できなかった。

## Follow-up

要件と既存運用を照合し、隔離環境で定期取得・成功世代保持を確認する。
