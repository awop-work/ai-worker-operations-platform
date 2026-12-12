# AWOP 基本設計書

**AI Worker Operations Platform ｜ 第2リリース**

AWOPは、チームでAIに開発を依頼し、誰の端末で何を変更し、どう確かめたかを追えるようにするサービスです。

> 本書は第2リリースで目指す動作と構成を示します。実装状況や試験結果は含みません。提供目標、公開前の試験と未決事項は[第8章](./08-operations.md)にまとめています。

**[第1部 システム設計を読む](./01-overview.md)** ｜ **[第2部 操作例を読む](./09-request-example.md)**

このページから各章をMarkdownで読めます。[HTML版](./awop-basic-design-release-2.html)はファイルを保存し、ブラウザで開くと本文検索と図の拡大が使えます。[PDF版（A4）](./awop-basic-design-release-2.pdf)は印刷・配布用です。

## 第1部 システム設計

Web、Control Plane、Local Runner、Protocolの役割と、各処理に必要な権限や条件を説明します。各節の参照欄から、要件と受け入れシナリオ（AC）を確認できます。

| 章 | 章名 | 内容 |
| --- | --- | --- |
| 01 | [システムの全体像](./01-overview.md) | 役割分担、Protocolへの依存と通信経路 |
| 02 | [参加者の権限と画面](./02-access-and-screens.md) | プロジェクト、認可、通知 |
| 03 | [依頼とチケットの受領](./03-request-and-assignment.md) | 公開範囲、調査への依存、実行先 |
| 04 | [開発の進行と判断](./04-workflow.md) | 状態遷移、承認、修正、統合、中止 |
| 05 | [データとインターフェース](./05-data-and-interfaces.md) | データの関係、通信契約と版管理、保存場所 |
| 06 | [実行環境と構成マップ](./06-runner-and-maps.md) | 実行の隔離、通信断、コード解析 |
| 07 | [改善提案とお問い合わせ](./07-improvement.md) | 提案の採否、報告と閲覧の範囲 |
| 08 | [運用と公開条件](./08-operations.md) | 削除、復旧、公開前の試験と未決事項 |

## 第2部 操作例

通販サイトの注文履歴に配送予定日を表示する依頼を例に、誰がどの画面で操作し、何を確認するかを順に追います。

| 章 | 章名 | 内容 |
| --- | --- | --- |
| 09 | [参加から受領まで](./09-request-example.md) | 環境の準備、相談、承認、調査と実装の受領 |
| 10 | [判断から完了・改善まで](./10-delivery-example.md) | 変更の判断、検証、統合、手順の改善 |

## 関連資料

[ドキュメント一覧](../README.md#ドキュメント一覧) ｜ [要件の目次](../requirements/README.md) ｜ [第2リリースの要件](../requirements/17-second-release.md) ｜ [システム構成とリポジトリ境界](../detailed-design/architecture/system-architecture.md) ｜ [設計判断の記録](../decisions/)
