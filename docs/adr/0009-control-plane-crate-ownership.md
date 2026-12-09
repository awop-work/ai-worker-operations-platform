# ADR 0009 Control Planeの業務ライブラリと永続化の責務

2026-12-09に `awop-control-plane` の `develop` へ取り込んだ。

## 背景

Control PlaneのHTTP処理、業務ルール、永続化が同じCrateにあり、どの領域が変更を引き受けるか分かりにくかった。内部Crateを先に分けて依存方向と公開APIを確認し、次に業務Crateのソースとテストを独立リポジトリへ移した。

## 責務と依存方向

| 所有者 | 責務 |
| --- | --- |
| Project Access | Project、メンバーシップ、権限、招待、RepositoryとRunnerの紐付け |
| Repository Map | Mapの版管理、解析の下書き、Baselineと増分Mapの公開 |
| Workflow | Request、Task Plan、Task受領、競合判定、Human Gate、実行結果の確定 |
| Control Plane本体 | HTTPとセッション認証、Workflow Controller、DB接続とMigration、複数領域をまたぐユースケース、Artifact、監査、BackupとRestore |

本体は3つの業務ライブラリを使う。Repository MapはProject Accessを、WorkflowはProject AccessとRepository Mapを使う。通信契約の型はProtocolを使う。 [直接依存先の一覧](../architecture/system-architecture.md#3-dependency方向)

## 永続化と配布

3つのライブラリは本体と同じプロセスで動き、一つのPostgreSQLを使う。各ライブラリが担当領域の読み書きを提供し、複数領域の状態を更新するユースケースは本体が一つのトランザクションで確定する。例えばBaselineの公開と関連Taskの更新は、まとめて成功させる。

## 独立ライブラリの版管理とCI

各ライブラリのソースと単体テストは、所有リポジトリで管理する。Control PlaneはGitリビジョンを固定し、`Cargo.toml`、`Cargo.lock`、`.cargo/config.toml` と `vendor/` の生成スナップショットを同じ変更で更新する。

各ライブラリの単独CIではフォーマット、Clippy、単体テスト、ビルドを確認する。Control PlaneのCIでは、採用した版の組み合わせでHTTP契約、認可、専用PostgreSQLでのトランザクション、配布ビルドを検証する。

3ライブラリの単独CIと、固定版を使ったControl PlaneのCIを確認してから `develop` に取り込んだ。 [分離計画と実施結果](../superpowers/plans/2026-12-09-control-plane-crate-separation.md) [作業Summary](../../implementation-tasks/summaries/2026-12/09/20261209T140103Z-control-plane-library-ci-coordinator.md)
