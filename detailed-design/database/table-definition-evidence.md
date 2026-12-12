# 業務Table定義の実DB Evidence

現在の業務Table・制約の正本は、対象Control Plane Releaseに同梱される `prisma/migrations` のSQLです。適用済みSQLの名前とチェックサムを `awop-db` で照合し、実DBの制約はControl PlaneのRust結合試験と変更対象のSQLで確認します。[Migration・制約・復旧手順](../../operations/recovery/migration-recovery.md)・[ローカルDBの検証環境](../../development/setup/local-postgresql.md#rust結合試験)

## 初期Schemaの検証記録（2026-08）

専用Local PostgreSQLでBaselineと業務Table Migrationの2件を適用しました。当時の試験6件では、38業務Table、Current・Active・Queued境界の部分Index 13件、Project複合参照、重複・必須値・Version・Generationの制約を確認しました。Table数とIndex数は初期Schemaの記録です。

## ADRとDB制約の境界

DBはNOT NULL、Project複合Foreign Key、Project内Unique、状態値、非負値、JSON構造、Current／Active境界を保護します。次の判断はDBの単純なConstraintだけではなく、Controller／受領Transactionで実装する後続境界です。

- 同一Operation IDの同一Payload Replayと異Payload拒否
- Command／Result／EventのSession、Execution、Restore Generation一致
- 旧Execution／旧Session／旧Restore Generationの受領拒否
- Change Reservationの範囲重複、Dependency Cycle、Task受領Atomicity
- Artifact Secret Scan、公開範囲、外部Gitの結果不明に対する再実行禁止

Integration Testの旧Generationケースは、Restore後に`is_current` Markerを条件に新Sessionを作る安全な書込み形を検証します。歴史上のGeneration行自体は監査・参照のため残るため、単純なForeign Keyだけで旧世代を失効させるものではありません。実際の受領Controllerは、現在Generation、Session、Execution、Operation Identityを同じTransaction境界で再確認します。

## 検証Evidence

- `prisma/schema.prisma`（2026年8月の初期検証で使用したモデル定義）
- `prisma/migrations/00000000000000_baseline/migration.sql`
- `prisma/migrations/00000000000001_awop_table_definitions/migration.sql`
- [AWOP-SCHEMA-IMPLEMENTATION Summary](../../implementation-tasks/summaries/legacy/AWOP-SCHEMA-IMPLEMENTATION/20260821T105112Z-worker-2.md)
- [AWOP-01-12実DBEvidence Summary](../../implementation-tasks/summaries/tickets/01-system-boundary/AWOP-01-12/20260820T222949Z-worker-3.md)
