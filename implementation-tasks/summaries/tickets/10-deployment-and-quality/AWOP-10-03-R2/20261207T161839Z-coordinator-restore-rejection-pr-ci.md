# AWOP-10-03-R2 実行Summary

- Worker: `coordinator`
- Attempt: 復元拒否試験の通常CIへの接続
- Outcome: `completed`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-12-07T16:18:39Z

## 実行結果

Stagingと同じ Control Plane `ecd2b5c7` を基準に、既存の復元拒否試験とCI設定だけを移した。[PR #181](https://github.com/awop-work/awop-control-plane/pull/181) の `7584b824c11591e92b0763a5f69629c5b258c636` で通常CIが成功した。PRはオープン。

## 変更Path

- control-planeの `.github/workflows/ci.yml` と `crates/awop-control-plane/src/backup_local_test.rs`
- specの `docs/migrations/rust/compatibility-matrix.md`

## 検証

- 専用のPostgreSQL 16に81件のMigrationを適用した。 `postgres_restore_stops_on_archive_or_project_deletion_failure` は1件成功、失敗・スキップ0件。別Projectのバックアップ、アーカイブ適用の失敗、削除記録再適用の失敗を同じ試験で確認した。終了時に今回の試験コンテナを片付けた。
- `git diff --check`、対象Rustファイルの整形、CIのYAMLとShell構文が成功した。
- GitHubのRust実DBステップで同じ試験が実際に実行され、1件成功、失敗・スキップ0件だった。 `check` と `Critical database gates` も成功した。手動実行専用ジョブは定義どおりスキップされた。[実DBジョブ](https://github.com/awop-work/awop-control-plane/actions/runs/47860273221/job/146772177726) [CI全体](https://github.com/awop-work/awop-control-plane/actions/runs/47860273221)

## Follow-up

- PRの取り込みは未実施。実S3での復元は従来どおり受け入れ範囲外。
