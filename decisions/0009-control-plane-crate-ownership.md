# ADR 0009 Control Planeの業務ライブラリと永続化の責務

- 決定日 2026-12-09

## 背景

Control PlaneのHTTP処理、業務ルール、永続化が同じCrateにあり、どの領域が変更を引き受けるか分かりにくかった。Rustの公開APIで境界を設け、各ライブラリの版を個別に更新できるようにする。 [分離計画と実施結果](../archive/plans/2026-12-09-control-plane-crate-separation.md)

## 責務と依存方向

Project Access、Repository Map、Workflowを独立ライブラリとする。Control PlaneのHTTP入口から、それぞれの公開APIを呼び出す。 [責務の一覧](../detailed-design/architecture/system-architecture.md#control-planeの業務ライブラリ) [直接依存先](../detailed-design/architecture/system-architecture.md#3-dependency方向)

## 永続化と配布

一つのControl Planeプロセスと一つのPostgreSQLで構成する。各ライブラリは担当領域の読み書きを提供する。Baselineの公開と関連Taskの更新など、複数領域にまたがる変更は本体が一つのトランザクションで確定する。

## 独立ライブラリの版管理とCI

各ライブラリのソースと単体テストは、所有リポジトリで管理する。Control PlaneはGitリビジョンを固定し、`Cargo.toml`、`Cargo.lock`、`.cargo/config.toml` と `vendor/` の生成スナップショットを同じ変更で更新する。

各ライブラリのCIではフォーマット、Clippy、単体テスト、ビルドを確認する。単体テストは各リポジトリで `cargo test --locked` を実行できる。Control PlaneのCIでは、採用した版の組み合わせでHTTP契約、認可、専用PostgreSQLでのトランザクション、配布ビルドを検証する。 [CI検証の記録](../implementation-tasks/summaries/2026-12/09/20261209T140103Z-control-plane-library-ci-coordinator.md)
