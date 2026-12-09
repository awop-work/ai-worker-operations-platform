# deployment-typescript-host-tests 実行Summary

- Task: deployment-typescript-host-tests
- Worker: slot-2
- Attempt: dfda9dae-f4d4-4580-8f35-5064874b97d1
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-09T15:52:35.032Z

## 実行結果

SQL Migration の検査を Rust に一部移行しました。模擬ホスト配布・復旧シナリオは未移行のため、未コミット修正を含む移行元 TypeScript は保持しています。コミット・外部接続は行っていません。

## 変更Path

- tools/awop-ops/tests/clean_deploy.rs

## 検証

- tools/awop-ops/cargo test --test clean_deploy: 成功: 2 passed、0 failed。模擬ホスト配布テストは含まれていません。
- git diff --check: 成功。

## Findings

- 報告（未検証）: 移行元の「ordered SQL migration list without model files」は sql_migrations_are_ordered_and_checksummed_without_models に対応し、両環境の順序、checksum、schemaChecksum 不在、出力権限を確認しています。AWOP_TEST_CONTROL_PLANE_SOURCE の指定も維持しましたが、実ソース指定での実行は未検証です。
- 報告（未検証）: 移行元の「invalid migration inputs before connecting」は invalid_migration_paths_are_rejected_before_manifest_creation に部分対応しています。欠落・シンボリックリンク・FIFO に対するマニフェスト生成拒否は確認しましたが、模擬 SSH が呼ばれないことは未検証です。
- 報告（未検証）: 残る配布前の外部作用抑止、稼働中リリースの維持、既存バイトの再使用、起動・ヘルス失敗と復旧、適用済み Migration の扱い、およびその他の移行元シナリオは未移行です。

## Follow-up

- 残りの模擬 SSH・合成リリースのシナリオを Rust に移し、各ケースの対応と実行結果を確認してから移行元 TypeScript を削除してください。
