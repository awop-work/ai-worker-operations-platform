# AWOP-10-03-R6 バックアップ失敗時の保持

- Worker: Coordinator
- Attempt: 既存PostgreSQLで取得失敗と削除失敗を確認
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-05T15:06:05Z

## 実行結果

6世代目の取得に失敗した場合と、取得後に最古世代の削除に失敗した場合の両方で、直前の5世代の全保存行と整合性検査結果が変化しないことを確認した。削除試行はPostgreSQLのトリガーで検知した。失敗時に6世代目が残らないこと、失敗を取り除くと同時実行した2回のうち1回だけが成功し、最古を削除して5世代を保持することも確認した。

## 変更Path

- `crates/awop-control-plane/src/backup_generation.rs` の既存試験。製品コード、CI、Migrationの変更なし。

## 検証

- `backup_generation.rs@9d48cc93` の `backup::generation::tests::stored_generations_are_inspected_without_restoring_and_retained_atomically` は1件成功。既存のローカルPostgreSQLで今回専用のDBを作り、80件のMigrationを適用した。同じDBで復元後のブラウザ認証も確認した。終了後、試験用DBとロールを削除した。[認証の検証](../AWOP-10-04-C1/20261205T150605Z-coordinator-browser-session-after-restore.md)
- 既存の整合性検査で別Projectには結果を開示せず、破損したバックアップの保持処理が失敗することを同じ試験で確認した。`git diff --check` は成功。S3は使用していない。

## Findings

- 初回は試験一覧を確認する補助処理が出力を閉じたため、試験開始前に終了した。出力を全て読み取るよう直したうえで再実行し、指定試験の実行結果を確認した。[Workerの変更記録](20261205T150419Z-slot-1-attempt-01.md)

## Follow-up

- 実VPSへの配布検証は移植計画で追う。
