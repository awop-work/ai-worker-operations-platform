# AI Worker Operations Platform

AWOPは、チームがAIに依頼した開発作業を管理するサービスです。依頼者が承認した範囲、担当者の端末で行った変更、検証結果をチケットごとに追えます。

## 初めて読む方へ

[第2リリースの基本設計書](basic-design/README.md)では、AWOPで目指す動作を説明しています。実装の進み具合は[正式チケット](implementation-tasks/README.md)で確認できます。

| 読みたい内容 | 最初に開くページ |
| --- | --- |
| 第1部 システム設計（01〜08） | [システムの全体像](basic-design/01-overview.md)から、権限、処理の流れ、データ、運用と公開条件を確認できます。 |
| 第2部 操作例（09〜10） | 注文履歴に配送予定日を表示する依頼を例に、[参加から受領まで](basic-design/09-request-example.md)と[判断から完了・改善まで](basic-design/10-delivery-example.md)を追えます。 |

GitHubでは[Markdownの目次](basic-design/README.md)から各章を開けます。[HTML版](basic-design/awop-basic-design-release-2.html)を保存してブラウザで開くと、本文の検索や図の拡大ができます。印刷や配布には[PDF版（A4・32ページ）](basic-design/awop-basic-design-release-2.pdf)を使えます。

[詳細設計書](detailed-design/README.md)は、画面・データベース・API・シーケンス・インフラの5冊と、別冊の[テーブル定義書](detailed-design/database/tables.md)で構成しています。操作別の索引から各冊の該当箇所へ移動できます。各冊のMarkdown、HTML、PDFは[分冊案内（HTML）](detailed-design/awop-detailed-design-release-2.html)から開けます。印刷する場合は[操作別のページ早見表（PDF）](detailed-design/awop-detailed-design-release-2.pdf)が便利です。

## ドキュメント一覧

### 要件と設計

| 目的 | 参照先 |
| --- | --- |
| 機能の仕様を確認する | [要件の目次](requirements/README.md)・[機能から探す](requirements/README.md#機能から探す)・[第2リリースの要件](requirements/17-second-release.md) |
| 公開の判断基準を確認する | [公開条件](requirements/11-release-plan.md)・[受け入れシナリオ](requirements/12-acceptance-scenarios.md)・[決定事項と未決事項](requirements/13-decisions.md) |
| 構成と役割分担を調べる | [4つの構成要素](basic-design/01-overview.md#awopを構成する4つの要素)・[実行時の通信経路](basic-design/01-overview.md#実行時の通信経路)・[システム構成](detailed-design/architecture/system-architecture.md)・[リポジトリの境界](detailed-design/architecture/system-architecture.md#2-物理repository境界) |
| 個別の設計を調べる | [画面設計書](detailed-design/ui/README.md)・[データベース設計書](detailed-design/database/README.md)・[API設計書](detailed-design/api/README.md)・[シーケンス図](detailed-design/sequence/README.md)・[インフラ設計書](detailed-design/infrastructure/README.md) |
| テーブルやAPIを検索する | [DB全体図](detailed-design/database/README.md#データベース全体図)・[機能別の物理ER図](detailed-design/database/README.md#機能別の物理er図)・[テーブル定義書](detailed-design/database/tables.md)・[操作別API一覧](detailed-design/api/operations.md)・[データベースの制約と検証](detailed-design/database/table-definition-evidence.md) |
| 画面の設計案を見る | [作業画面の設計案](detailed-design/ui/awop-09-18-workspace-redesign.md)・[画面の参考資料](detailed-design/ui/references/awop-console-v7/README.md) |
| 設計判断の背景を調べる | [設計判断の記録（ADR）](decisions/)・[リポジトリの分離](decisions/0008-decoupled-application-and-repository-boundaries.md)・[Control Planeの業務処理と永続化](decisions/0009-control-plane-crate-ownership.md) |

### 開発と運用

| 目的 | 参照先 |
| --- | --- |
| 開発環境を用意する | [ローカル環境の構築](development/setup/local-development.md)・[開発用PostgreSQL](development/setup/local-postgresql.md)・[開発エージェントの起動](development/setup/local-development.md#development-agents) |
| 開発の進め方を確認する | [開発エージェントの指示と検証](development/guidelines/agent-instructions.md)・[作業別の手順](.agents/skills/README.md)・[テストと利用手順の確認](development/testing/) |
| 実装状況を調べる | [正式チケット](implementation-tasks/README.md)・[着手順と依存関係](implementation-tasks/EXECUTION_ORDER.md)・[作業記録](implementation-tasks/summaries/README.md) |
| 配布を準備する | [配布手順](operations/deployment/release-operations.md)・[ステージング環境のHTTPS設定](operations/deployment/staging-https.md) |
| 障害に対応する | [ロールバックと復旧の判断](operations/recovery/rollback-recovery-decision.md)・[マイグレーション失敗時の復旧](operations/recovery/migration-recovery.md)・[バックアップからの復元](operations/backup/control-plane-recovery.md) |

### 調査と過去の資料

| 目的 | 参照先 |
| --- | --- |
| Rust移植時の検証を確認する | [機能と契約の一覧](research/migrations/rust/feature-inventory.md)・[互換性の検証](research/migrations/rust/compatibility-matrix.md)・[通信契約の調査](research/migrations/rust/contract-probe.md) |
| 技術調査と監査の結果を調べる | [技術検証](research/spikes/)・[機能別の調査](research/investigations/)・[監査記録](research/audits/)・[開発エージェントの検証](research/skill-validation/) |
| 以前の仕様や計画を確認する | [第1リリースの要件と図](requirements/versions/v1/requirements-draft.md)・[初期の実装計画](implementation-plan.md)・[検討案と過去の記録](archive/README.md) |

過去のチケットや作業記録に記載されたパスは、[資料の移動先一覧](archive/paths.md)から探せます。

## ローカル環境の構築

WebとControl Planeを手元で起動するには、[ローカル開発の手順](development/setup/local-development.md)に沿ってリポジトリと環境変数を準備します。DBの設定は[開発用PostgreSQL](development/setup/local-postgresql.md)を参照してください。

## 実装リポジトリ

- APIとワークフローを管理するRustサーバー [`awop-control-plane`](https://github.com/awop-work/awop-control-plane)
- ブラウザ向けのUI [`awop-web`](https://github.com/awop-work/awop-web)
- 利用者の端末でタスクを実行するLocal Runner [`awop-runner`](https://github.com/awop-work/awop-runner)
- Web、Control Plane、Local Runnerで共有する[通信契約とバージョン規則](basic-design/05-data-and-interfaces.md#protocolの構成とバージョン管理)を定める [`awop-protocol`](https://github.com/awop-work/awop-protocol)
- WebとControl Planeの配布、ローカル開発環境、要件・チケットの文書検査 [`awop-ops`](https://github.com/awop-work/awop-ops)（非公開）
