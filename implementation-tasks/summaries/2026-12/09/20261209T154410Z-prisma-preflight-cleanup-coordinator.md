# Rust移植後の旧Prismaモデル削除

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `spec`, `control-plane`
- Updated At: 2026-12-09T15:44:10Z

## 実行結果

Control Planeの配布前検査から旧Prismaモデルへの依存を取り除き、`migration.sql` の名前とチェックサムを照合するようにした。Control Planeの `.prisma` ファイル16件を削除した。適用済みDBとの照合には、既存SQL 81件と `_prisma_migrations` の記録を引き続き使う。

## 変更パス

- `spec`: `tools/awop-ops/src/preflight.rs`, `scripts/deployment/clean-deploy.test.ts`, `docs/dev/table-definition-evidence.md`
- `control-plane`: `prisma/schema.prisma`, `prisma/models/*.prisma`

## 検証

- `npm run test:deployment` は102件成功。`npm run check:deployment` はStaging・本番の設定検査に成功。
- 旧モデルを削除した実際のControl Planeソースを使い、両環境向けの配布前検査でSQL 81件の名前とSHA-256が一致することを確認。
- `tools/awop-ops/cargo test --quiet` は21件成功。両リポジトリで `git diff --check` が成功。`prisma/migrations` に差分なし。

## 取り込み時の順序

配布前検査の更新を先に取り込み、その後Control Planeの旧モデル削除を取り込む。差分は未コミット。実環境への配布は未実施。
