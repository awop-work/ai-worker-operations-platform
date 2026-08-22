# AWOP-01-12: 専用Local PostgreSQL準備と実DBEvidence

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：`requirements/01-overview.md` 3.2、`requirements/10-deployment-and-quality.md` 17.2、18.2
- 対応AC：AC-03、AC-17のDB基盤条件
- 対象Ticket：AWOP-01-09
- 依存：AWOP-01-09の実装受入、AWOP-01-13のProvisioning完了

## 目的

AWOP-01-09の空DBMigrationとTest DB resetを、共有・本番相当DBへ触れずに実行できる専用Local PostgreSQL環境を準備し、実DBのEvidenceを残す。

## 対象

- [x] native PostgreSQLまたは既存のLocal containerなど、再現可能なローカルProvisioning方式、対応Version、起動・停止・破棄手順を記録する
- [x] 開発用DBとTest reset用DBを分離し、`DATABASE_URL`と`TEST_DATABASE_URL`の対象を明示する
- [x] 既存のPrisma Schema、初期Migration、`db:test:reset`を使い、専用DBへ初期Migration適用とTest DB resetを実行する
- [x] 実行結果、接続先の安全確認、再実行手順をSecretを含まないSummaryへ記録する

## 対象外

- Prisma Schema、Migration、業務Table、業務制約、Test Frameworkの変更
- 外部DB、VPS、共有DB、本番相当DB、外部Serviceへの接続
- SQLiteへのProvider変更
- Docker image取得、Package導入、OS設定変更など別途承認が必要な外部または永続状態の変更

## 受け入れ条件

- [x] PostgreSQLがlocalhost、`127.0.0.1`、または`::1`だけで利用でき、開発用DBとTest用DBが別Databaseとして確認できる
- [x] `DATABASE_URL`と`TEST_DATABASE_URL`が異なり、`db:test:reset`の安全Guardを通過する
- [x] 専用の空DBへ初期Migrationを適用し、同じTest DBへreset後のMigration再適用を実DBで確認できる
- [x] 起動・停止・DB分離・reset・Evidence確認の手順を別の開発者が再現できる
- [x] 接続先不明、共有DBの可能性、外部接続、Secret検査失敗のいずれかがある場合は実行を安全停止し、未完了として記録する

## 検証

- [x] PostgreSQL Server、接続先、Database分離の確認
- [x] `npm run db:migrate`または同等の初期Migration適用
- [x] `npm run db:test:reset`と`RUN_DATABASE_INTEGRATION=1`の実DB Integration Test
- [x] 非Localhost、未設定、開発DBと同一URLを拒否するreset Guardの否定Test
- [x] Summary、設定例、手順にSecret、Credential、Token、接続文字列、絶対Pathがないことの確認

## 実装メモ

既存の`prisma`、`scripts/database/reset-test-database.mjs`、`tests/integration/prisma-baseline.test.mjs`を再利用する。Provisioning方式は既存のローカル資源から最小のものを選び、Docker image取得や外部接続が必要になった場合は承認なしに進めず、Blockerとして報告する。

## Coordinator Review

Migration tree修正後のAttempt 2で、専用`awop_dev`への初期Migration、`awop_test`のreset後Migration再適用、明示Opt-in実DB Integration Test 4件成功、Host loopback接続、未設定・同一Database・非Localhostのreset Guard否定ケースを確認した。独立したMigration履歴確認でも両DatabaseのBaseline適用済みを確認し、受入条件を満たしたため受入とする。
