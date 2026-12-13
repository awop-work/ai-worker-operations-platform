# 第2リリースの基本設計書

- Worker `coordinator`
- Attempt 手動記録（20261212T140935Z）
- Outcome `completed`（基本設計書の整備）
- Execution Repository `spec`
- Updated At 2026-12-12T14:09:35Z

## 実行結果

「注文履歴に配送予定日を表示する」依頼を例に、利用者が操作する画面と、処理を担うWeb、Control Plane、Local Runnerの役割を全8章にまとめた。各節から関連する要件や受け入れシナリオを参照できる。共有用に目次付きのPDFを作成した。

## 変更Path

- [基本設計書の目次](../../../../basic-design/README.md)と同ディレクトリの第1〜8章
- [共有用PDF](../../../../basic-design/awop-basic-design-release-2.pdf)
- [README](../../../../README.md)に基本設計書へのリンクを追加

## 検証

- Markdownのリンク175件（見出し指定123件）の参照先、AC-01〜38の対応、表23件の列数を確認。Mermaidの図8件を描画できた。
- PDFの全24ページを画像で確認。内部リンク55件の移動先を照合し、外部リンクや本文・文書情報へのローカルパスの混入がないことを確認した。
- `git diff --check`、`git diff --cached --check`、新規Markdownの空白検査に合格。

## Findings

[第2リリースの要件](../../../../requirements/17-second-release.md)に基づく目標設計。第8章に提供目標、公開に必要な試験、未決事項を区別して記載した。文書整備のため製品の実装状況や試験結果は検証していない。コミット、PR作成、外部公開は行っていない。

## Follow-up

設計を更新する際は、該当章と要件の参照を照合し、共有用PDFも更新する。
