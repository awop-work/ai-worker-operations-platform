# G2 Control Plane バックアップ・復元の旧試験照合

- Worker: Coordinator
- Attempt: `69a936d0-5dcc-4198-bd92-1c00afcfa864` の回収と補足検証
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-05T11:26:38Z

## 実行結果

旧Control Plane `26d9455` の保持・整合性8件と復元後の待機・再ログイン3件を現行のRust実装・試験に照合した。Workerの報告を部分結果として回収した。[11件の照合](20261205T112527Z-g2-control-plane-backup-restore-test-parity-slot-2-attempt-01.md)

## 変更Path

- 製品コードの変更なし。

## 検証

- Workerは `reports_database_and_each_corrupt_artifact_without_restoring` を実行し、DBとArtifactの破損検出が成功した。最初のフィルターで実行件数が0だったため、実在するテスト名に直した。
- Coordinatorは同じビルド済みRust試験を再利用した。保持5世代と失敗時の保持、12時間の間隔、復元前検査、同時刻の識別子順、Payload破損と重複IDの拒否を、追加5試験で確認した。5件とも成功。ソースは `control-plane:crates/awop-control-plane/src/backup.rs@e54d1058` と `backup_integrity.rs@7cbe2ad3`。
- 過去の専用DB実行では単一Projectでバックアップからの復元が通っている。今回とは `backup_local_test.rs` の版が異なる。実DBでの復元順序、保持処理の失敗時の状態、復元前から待機中のTask、再ログイン条件の今回の実行証拠はない。S3は未使用。[過去の記録](../01/20261201T070937Z-runner-state-and-control-plane-tests.md)

## Follow-up

- 同じ隔離PostgreSQL環境で、復元と保持のうち残っている条件をまとめて確認する。旧試験を全件確認済みとして集計しない。
