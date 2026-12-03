# AWOP-10-03-R2 Control Plane Rust のローカル取得・復元

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T02:19:52Z

## 実装

- `awop-db capture-backup-local <project> <backup> <schema-version>` を追加。単一 Project のローカル DB で PostgreSQL のスナップショットをエクスポートし、同じスナップショットを使う `pg_dump` と添付メタデータを照合する。添付の暗号を解き、保存済みのサイズと SHA-256 に一致することを確認する。削除済み添付は削除記録として保存し、取得失敗時には成功世代を置き換えない。
- `awop-db restore-backup-local <project> <backup> <schema-version> <previous-generation>` を追加。保存内容のチェックサム、対象 Project、スキーマ版を検証してから、空の別 DB と新しいボリュームに復元する。復元先 DB の削除記録を照合し、残す添付を暗号化して読み戻した後、既存の復元世代切替と失効処理を実行する。DB の復元には単一トランザクションを使う。
- DB 接続は既存のローカル資格情報の形式を使う。異なる PostgreSQL メジャー版のアーカイブツールは処理前に拒否する。

## 検証

- SQL 79 件を適用した隔離 PostgreSQL 16 と新しい専用ボリュームで取得・復元を確認した。添付が欠落すると取得が失敗し、改変済みアーカイブと異なるスキーマ版は復元の副作用より前に拒否された。
- CLI から PostgreSQL 16 の `pg_dump` と `pg_restore` を実行した。復元先は世代 4、旧 Browser Session は `REVOKED`、添付本体は保存対象の 1 件。削除済み添付の本体は復元先に作られなかった。PostgreSQL 19 のツールは処理前に拒否された。
- 同じ用途の Rust テストを別の隔離先で実行し、失敗 0 件。配布対象の固定 Cargo ビルドは [C1〜C10 の検証記録](../../../2026-11/27/20261127T021952Z-coordinator-control-plane-local-followthrough.md) を参照。

## ローカルで使う設定

両コマンドは Control Plane と同じ `CREDENTIALS_DIRECTORY`、`AWOP_DATABASE_URL_CREDENTIAL`、`AWOP_ARTIFACT_ENCRYPTION_KEY_CREDENTIAL`、`AWOP_BACKUP_ENCRYPTION_KEY_CREDENTIAL` を読む。取得時の `AWOP_ARTIFACT_VOLUME_DIRECTORY` は取得元、復元時はまだ存在しない復元先ディレクトリを指す。復元先 DB の資格情報は `AWOP_RESTORE_DATABASE_URL_CREDENTIAL` で指定する。先に復元前の世代番号を記録し、復元先の DB とボリュームは成功を確認するまで隔離する。これらはローカルの手動操作で、複数 Project の本番バックアップ、外部転送、定期実行、配布先の切替は後続工程に属する。
