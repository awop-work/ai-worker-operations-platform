# AWOP-10-03-R2 PostgreSQLとArtifactの復元

- Worker: Coordinator
- Attempt: G2の旧試験照合に残ったローカルアーカイブの実行
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-05T12:32:53Z

## 実行結果

合成データを使い、現在のRust版でPostgreSQLとArtifactのバックアップ・復元を確認した。保存対象のArtifact本文が欠けているとアーカイブ取得前に失敗した。復元世代の不一致と改ざん済みのDBアーカイブは適用前に拒否した。正常な復元では元のArtifact本文が一致し、削除済みのArtifactは戻らず、旧ブラウザセッションは失効した。

## 変更Path

- 製品コードの変更なし。

## 検証

- 既存のローカルPostgreSQLに専用DBを2件用意した。取得元に80件のMigrationを適用し、復元先にはテーブルがない状態からPostgreSQLのアーカイブを適用した。
- `crates/awop-control-plane/src/backup_local_test.rs@ce8b3a90` の `backup::local::test::postgres_snapshot_and_artifact_restore_leave_no_old_browser_session` を実行し、1件成功。CIと同様に取得元と同じPostgreSQLの `pg_dump` と `pg_restore` を使った。
- 試験後は専用DBとロール、一時ファイルを削除した。

## Findings

- Artifactを含む復元と旧セッションの失効を、現在の実装で確認した。復元後のブラウザでの再ログイン操作と保持世代の障害時処理は今回の試験範囲に含まれない。[旧試験照合](../../../2026-12/05/20261205T112638Z-coordinator-g2-backup-restore-fixture-check.md)

## Follow-up

- 保持処理失敗時のDB状態と復元後の再ログインの検証を引き継ぐ。
