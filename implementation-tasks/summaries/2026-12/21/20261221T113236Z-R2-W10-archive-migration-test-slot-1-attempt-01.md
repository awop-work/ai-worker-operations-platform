# R2-W10-archive-migration-test 実行Summary

- Task: R2-W10-archive-migration-test
- Worker: slot-1
- Attempt: 1529d096-ef76-41d2-baa2-0c2077471bb3
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-21T11:32:36.646Z

## 実行結果

BEFORE_NOTIFICATIONSの移行履歴更新条件を通知移行以降の範囲指定に変更しました。変更は1行のみで、整形、オフラインコンパイル、差分検査に成功しました。

## 変更Path

- crates/awop-control-plane/src/backup_local_test.rs

## 検証

- rustfmt --edition 2024 --check crates/awop-control-plane/src/backup_local_test.rs: 成功。整形差分なし。
- cargo test --locked --offline -p awop-control-plane --lib --no-run: 成功。指定のCargo環境変数を設定し、通常のtargetでライブラリ試験をコンパイルしました。試験実行は含みません。
- git diff --check -- crates/awop-control-plane/src/backup_local_test.rs: 成功。差分の問題なし。

## Findings

- 報告（未検証）: 通知移行を境界にすることで、20261222030000_legacy_integration_selectionを含む後続の移行記録も試験トランザクション内で未適用になります。
- 報告（未検証）: 通知・問い合わせ5表の退避、履歴欠落・未完了・部分的なテーブル構成の拒否、正しい旧版の受理、ロールバック、既存の試験名を維持しました。復元処理、移行ファイル、CI、共通データに変更はありません。
- 報告（未検証）: 専用DB試験と全体試験は担当範囲外のため未実行です。

## Follow-up

- Coordinatorは専用PostgreSQLで、全移行適用済みのawop_cp_local_restore_sourceと空のawop_cp_restore_fixtureを使用し、cargo test --locked --offline -p awop-control-plane --lib backup::local::test::postgres_restore_stops_on_archive_or_project_deletion_failure -- --ignored --exact を実行して旧版の受理と不整合の拒否を確認してください。
