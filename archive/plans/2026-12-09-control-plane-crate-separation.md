# Control PlaneのCrate分離とライブラリ化の計画

内部Crateで責務の境界を確立してから、業務Crateを独立リポジトリに移す。 [設計決定](../../decisions/0009-control-plane-crate-ownership.md)

## 実施順と受け入れ条件

| 順序 | 作業 | 受け入れ条件 |
| --- | --- | --- |
| 1 | 業務領域と永続化の責務を整理する。 | 各領域の所有者と、複数領域をまたぐトランザクションの担当が決まっている。 |
| 2 | Project Accessを内部Crateに分ける。 | Project、メンバーシップ、権限、招待、Bindingを公開APIから扱える。 |
| 3 | Repository Mapを内部Crateに分ける。 | Mapの版管理と公開処理を呼び出せる。Baseline公開と関連Taskの更新が一括で確定する。 |
| 4 | Workflowを内部Crateに分ける。 | BrowserとRunnerのTask受領、Request、Task Plan、結果受付の既存経路が動く。同時受領での二重更新を防げる。 |
| 5 | 内部Crateの分離を受け入れる。 | 依存方向、既存API、DB整合性、配布ビルドを確認できる。 |
| 6 | 独立リポジトリにする範囲を決める。 | ライブラリの責務、依存先、版の更新方法、CIの分担をADRに記録する。 |
| 7 | Project Access、Repository Map、Workflowの順に独立リポジトリへ移す。 | 3ライブラリの単独CIが通り、本体が固定版を使って既存の結合テストと配布ビルドを通過する。 |

## 実施結果

手順1〜7を完了した。単独CIと統合CIを確認し、3つのライブラリの固定版を使う構成を `awop-control-plane` の `develop` に取り込んだ。 [取り込みの記録](../../implementation-tasks/summaries/2026-12/09/20261209T141811Z-control-plane-library-develop-merge-coordinator.md)
