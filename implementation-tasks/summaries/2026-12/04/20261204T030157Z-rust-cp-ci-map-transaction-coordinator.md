# 増分MapのPostgreSQL回帰試験 実行Summary

- Task: rust-cp-ci-map-transaction
- Worker: Coordinator
- Attempt: 手動検証
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-04T03:01:57Z

## 実行結果

[Workerの変更](./20261204T025532Z-rust-cp-ci-map-transaction-slot-1-attempt-01.md)を既存のローカルPostgreSQLで検証した。公開適用試験の専用Projectに、担当者のロールと所属が不足していたため、試験データを補った。公開適用は共有試験DBのクローンだけに書き込み、書込試験は共有試験DB上で変更を巻き戻す。

## 変更Path

- `.github/workflows/ci.yml`
- `crates/awop-control-plane/src/map_incremental_application.rs`

## 検証

- 80件のMigrationを適用して照合し、Browser HTTP前提試験1件を実行した。CIから抽出したCargoコマンドで増分Mapの2件が成功し、失敗・ignoreは0件だった。
- Artifact不足時の巻戻し、Map昇版とTaskのDONEへの遷移、履歴と監査、同じ変更の再送拒否を確認した。共有DBの対象タスクが試験前後で一致し、専用Projectはクローンにだけ保存された。
- `bash -n`、対象ファイルの `rustfmt --check`、`git diff --check` は成功した。この試験用に作成したDB2件を削除した。

## Findings

- GitHub Actionsでの実行は未確認。

## Follow-up

- 既存のPostgreSQL CIへの追加が残るのはFinalizer関連5件とローカルバックアップ復元1件。
