# AWOP-05-10-R35 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録 `migration-schema-compatibility`
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-12-07T01:30:31Z

## 実行結果

Control Plane PR #178の重要DB試験で、既存のPrismaテストが別スキーマにマイグレーションを適用すると失敗した。新しいDDLの `public` 固定を外し、既存のマイグレーションと同じく接続先で選ばれたスキーマに適用するよう `068c848` で修正した。

## 変更Path

- `prisma/migrations/20261206010000_runner_request_preparation/migration.sql`

## 検証

- テスト専用PostgreSQLで従来の80件から新しい1件だけを前進適用し、81件を照合した。同じDBの別スキーマにも適用し、各スキーマに対象6列が揃うことを確認した。
- テストDBとロールは終了時に削除した。結果ファイルが残って一時ディレクトリの削除が失敗したため、該当ファイルとディレクトリを削除し、検証手順の後片付けに反映した。
- 修正後のCI `47727797991` のRust・実DB契約試験は成功。重要DB試験は確認中。

## Findings

- Rustの既定スキーマでの前進更新に加え、旧Prisma試験で使う別スキーマへの適用も成立した。実Stagingへの反映は未確認。

## Follow-up

- PRの重要DB試験を確認し、Stagingへの配布と既存のRunner依頼を検証する。
