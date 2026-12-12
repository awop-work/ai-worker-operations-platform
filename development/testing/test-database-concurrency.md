# Test Database 並行Transaction検証

Rust Control Planeの並行Transactionと制約は、Control Planeリポジトリの実DB結合試験で確認します。対象の挙動に対応する試験と、試験が必要とする専用DBを確認してください。Session更新の競合は `liveness_database`、Migration履歴とControllerロックは `database_contract` にあります。[ローカルDBの検証環境](../setup/local-postgresql.md#rust結合試験)

試験の記録には、対象の論理DB名、試験名、成功・失敗、失敗段階を含めます。接続情報やRaw Logは記録しません。

## 初期Schemaの検証記録（2026-08）

当時の専用DBでは、同じExpected Versionでの並行更新の結果が1件成功・1件不成立となり、最終Versionが1になることを確認しました。重複User identityが拒否され、Rollback後に合成データが残らないことも確認しました。[業務Tableの検証記録](../../detailed-design/database/table-definition-evidence.md)
