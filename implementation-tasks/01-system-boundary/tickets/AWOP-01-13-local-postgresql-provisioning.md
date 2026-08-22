# AWOP-01-13: 専用Local PostgreSQL Provisioning

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：`requirements/01-overview.md` 3.2、`requirements/10-deployment-and-quality.md` 17.2、18.2
- 対応AC：AC-03、AC-17のDB基盤条件
- 依存：AWOP-01-09の実装受入、CoordinatorによるLocal Docker Image取得の明示承認

## 目的

実DBEvidenceを取得できるよう、既存の別用途DBを流用せず、loopback接続だけを許可する専用Local PostgreSQLと開発用・Test用Databaseを用意する。

## 対象

- [x] 既存Docker daemonを使い、Coordinatorの承認後に公式`postgres:16-alpine` Imageを取得する
- [x] `awop-local-postgres`専用Containerと専用Volumeを作成し、Host側は`127.0.0.1:5432`だけへBindする
- [x] 開発用DatabaseとTest reset用Databaseを別Databaseとして作成し、接続確認を行う
- [x] 起動・停止・再作成・破棄の対象を専用Containerと専用Volumeに限定し、再現手順を記録する
- [x] AWOP-01-12へ引き渡せる安全な`DATABASE_URL`と`TEST_DATABASE_URL`の設定例を、Credentialなしで記録する

## 対象外

- 既存の`db`、`test-db`、MySQL、共有Container、外部DB、本番相当DBの停止・変更・流用
- Docker Compose全体の停止、一括削除、未確認Resourceの変更
- 外部VPS、外部Service、Repository内容、Secret、Credential、Tokenの送信
- Prisma Schema、Migration、Reset Script、Productコード、Test Frameworkの変更

## 受け入れ条件

- [x] `awop-local-postgres`が専用Resourceとして起動し、PostgreSQL Server VersionとContainer状態を確認できる
- [x] Host側の公開先が`127.0.0.1:5432`だけで、開発用DatabaseとTest用Databaseが異なることを確認できる
- [x] `DATABASE_URL`と`TEST_DATABASE_URL`の接続先が異なり、既存の別用途DBへ向いていないことを確認できる
- [x] 再起動後も専用Volumeから復帰し、起動・停止・再作成・破棄手順を別の開発者が再現できる
- [x] Image取得、Container作成、Volume作成、DB作成の対象と副作用をSummaryへ記録し、CredentialやRaw Logを記録しない
- [x] Image取得または対象安全性が承認・確認できない場合は、Resourceを変更せずBlockedとして記録する

## 検証

- [x] Image、Container、Volume、Port Bind、PostgreSQL Versionの確認
- [x] 開発用DatabaseとTest用Databaseの分離確認
- [x] `DATABASE_URL`と`TEST_DATABASE_URL`のLocal接続確認
- [x] 既存別用途Containerを変更していないことの確認
- [x] 再起動後のDatabase存在確認と`git diff --check`

## 実装メモ

Image取得はユーザー承認後にのみ行う。認証を必要としないloopback専用のLocal開発構成を採用し、接続情報をRepositoryへ保存しない。Provisioning完了後、CoordinatorはAWOP-01-12を再Dispatchして初期Migration、Test DB reset、実DB Integration Evidenceを取得する。

## Coordinator Review

公式Image、専用Container、専用Volume、`127.0.0.1:5432`、PostgreSQL 16.15、`awop_dev`／`awop_test`の分離、専用Container再起動後の復帰を実環境で確認した。既存の別用途Resourceは変更していない。AWOP-01-12の実DBEvidenceは別Taskで継続する。
