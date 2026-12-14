# AWOPのローカルDockerグループ統合

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec（作業記録のみ）
- Updated At: 2026-12-14T01:05:05Z

## 実行結果

PostgreSQL 16とMailpitを既存のComposeプロジェクト `ai-worker-operations-platform` にまとめた。両サービスは別々のコンテナで稼働し、Docker Desktopから一括操作できる構成にした。

## 変更Path

- ローカルのAWOP設定ディレクトリに `docker/mailpit.compose.yaml` を新規作成。製品コードと既存のPostgreSQL定義の変更はなし。
- 旧Mailpitを停止したまま `awop-local-mailpit-backup` に改名。手元の同じイメージ（v1.27.4）で `awop-local-mailpit` を作成した。過去のメールは移行していない。

## 検証

- Compose設定検査に合格。グループ単位で両サービスの停止（終了コード0）と起動を確認。再起動後は1グループに2サービスが表示され、どちらもhealthy。
- PostgreSQLのコンテナIDと専用ボリューム `awop-local-postgres-data` の一致を確認。開発DB `awop_dev` と試験DB `awop_test` に読み取り専用で接続できた。初期化、Migration、リセットは実施していない。
- ホスト側の公開はループバックの5432と8025のみ。PostgreSQLのTCP接続、Mailpitの画面と準備確認のHTTP 200を確認した。

## Findings

同じComposeプロジェクト内でPostgreSQLとMailpitは別のファイルで定義されている。片方のファイルだけで操作するともう一方が孤立したサービスとして扱われるため、孤立コンテナの削除は行わない。旧Mailpitはグループ外に停止状態で保管している。

## Follow-up

一括起動は `docker compose -p ai-worker-operations-platform start`、一括停止は `docker compose -p ai-worker-operations-platform stop` を使う。旧Mailpitの削除は今回の対象外。
