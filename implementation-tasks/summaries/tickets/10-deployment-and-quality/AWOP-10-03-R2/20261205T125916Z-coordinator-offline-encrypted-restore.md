# AWOP-10-03-R2 暗号化ファイルからのオフライン復元

- Worker: Coordinator
- Attempt: G2の運用CLIによるバックアップ・復元の実DB検証
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-05T12:59:16Z

## 実行結果

現行のRust運用CLIで、バックアップのカタログDBに接続せず、暗号化ファイルから2つの合成Projectを復元できた。改ざん、状態ファイルのダイジェスト不一致、削除台帳への接続失敗では復元を拒否した。保存後に削除されたProjectとArtifactは復元先に出ず、他方のProjectと元のArtifact本文は残った。成功した5世代を保持し、削除が準備段階のProjectを削除済みとして扱わないことも確認した。

## 変更Path

- 製品コードと配布設定の変更なし。

## 検証

- 既存のローカルPostgreSQLに合成データ専用DBを3件準備し、取得側へ80件のMigrationを適用した。S3には接続していない。
- `crates/awop-control-plane/src/backup_local_test.rs@ce8b3a90` の `backup::local::test::operator_cli_recovers_two_projects_from_an_encrypted_file_without_a_catalog` を実行し、1件成功した。CLIのアーカイブ処理 `backup_cli.rs@3e08ae61` は子プロセスへ渡す環境を制限する。最初は試験用アーカイブツールへの設定の渡し方が合わず失敗し、試験の設定を直して再実行した。
- 試験後に専用DB、ロール、一時ファイルを削除した。

## Findings

- 暗号化ファイルからの運用CLIによる復元を、取得元を切断した状態も含めて確認した。[通常のローカル復元](20261205T123253Z-coordinator-postgresql-artifact-restore.md)

## Follow-up

- 配布環境への導入検証と、旧試験の残りの条件は引き続き移植計画で追う。
