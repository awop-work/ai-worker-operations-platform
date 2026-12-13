# 基本設計書でProtocolの責務と通信経路を説明

- Worker `coordinator`
- Attempt 手動記録（20261212T151434Z）
- Outcome `completed`（基本設計書の更新）
- Execution Repository `spec`
- Updated At 2026-12-12T15:14:34Z

## 実行結果

[要件10の実装上の前提](../../../../requirements/10-deployment-and-quality.md#172-実装上の前提)、[ADR 0008](../../../../decisions/0008-decoupled-application-and-repository-boundaries.md#決定)、[各アプリケーションの依存先](../../../../detailed-design/architecture/system-architecture.md#3-dependency方向)に沿って、Protocolを主要な構成要素の一つとして説明した。ビルド時に参照する通信契約と、実行時の通信経路を別々の図にした。チケットの二重受領を例に、要求の形式を定めるProtocolと受領の可否を判断するControl Planeの役割を示した。

## 変更Path

- [リポジトリの案内](../../../../README.md)・[基本設計書の目次](../../../../basic-design/README.md)
- [第1章の構成図](../../../../basic-design/01-overview.md#awopを構成する4つの要素)・[第5章の通信契約と版管理](../../../../basic-design/05-data-and-interfaces.md#protocolの構成とバージョン管理)
- [HTML版](../../../../basic-design/awop-basic-design-release-2.html)・[PDF版](../../../../basic-design/awop-basic-design-release-2.pdf)

## 検証

- Markdownは13ファイルの内部リンク264件（見出し等147件を含む）を確認した。全角スペースと差分の空白検査に問題はなかった。
- HTMLは外部通信を遮断し、目次、検索、図の拡大、第1章と第5章の相互リンク、画面幅320〜1440pxの表示を確認した。図9点を表示し、重複IDやリンク切れはなかった。
- PDF全32ページと内部リンク86件を確認した。第1部は2ページ、第2部は27ページから始まり、3ページと16ページを相互参照できる。

## Findings

決定事項の対応、未決事項、要件とテストの対応の3検査は、既存のA-25、B-09、P0の範囲などに関する指摘で失敗した。いずれも変更前の検査結果と一致した。

## Follow-up

今回の変更は基本設計書と案内に限定した。公開やリポジトリへの送信は行っていない。
