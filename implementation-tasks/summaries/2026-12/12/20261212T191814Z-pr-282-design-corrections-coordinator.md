# 第2リリースの詳細設計書とテーブル定義書のレビュー指摘修正

- Worker `coordinator`
- Attempt 手動記録（20261212T191814Z）
- Outcome `completed`
- Execution Repository `spec`
- Updated At 2026-12-12T19:18:14Z

## 実行結果

[PR #282](https://github.com/awop-work/ai-worker-operations-platform/pull/282) のP2 7件、P3 5件を修正し、既存ブランチ `docs/release-2-detailed-design` を `672df1ef` から [`c607de49`](https://github.com/awop-work/ai-worker-operations-platform/commit/c607de49e27cda88f03723bc4693e6c2ab70f04a) へ更新した。要件、Protocol、DBスキーマ、実行コードは変更していない。

## 変更Path

- `detailed-design/ui/`、`api/`、`sequence/` の画面設計、通信条件、処理分岐
- `detailed-design/database/`、`infrastructure/` のDB保証範囲、テーブル定義、保存条件、復元手順
- `detailed-design/diagrams/` の図7枚。合わせてMarkdown・HTML・PDF各6件とSVG 7件の計25件。

## 検証

- 第2リリース要件、AC-14・30・35・37、復旧手順、Protocol `c0fc610e8a`、Control Plane `82266bea7c` の照合結果に基づき12件を確認。
- Markdown 9件の内部リンク2,391件、HTML 6冊の参照2,056件と案内111件、84表の定義とER図の相互参照を確認した。4種類の表示幅で目次、検索、拡大とSQL定義の展開を検査した。
- 分冊案内を含むPDF全293ページを描画し、修正箇所の文面、代表ページの表示、内部リンク1,415件の移動先を確認した。生成・確認用の一時コードの型検査、差分と空白の検査に合格。
- GitHub上の先頭コミット、PR全124ファイル、競合なしを確認。専用作業ツリーは開始前・Push後ともに差分なし。元の作業ツリーでは既存の112件を保全した。

## Findings

追加範囲の承認と再承認後の担当者操作、統合未確認とオフライン時の違い、内部工程の非表示、コンテナ内の許可を明示した。元DBが失われた場合のProject記録とSHA-256、書き込み停止後のS3現行台帳の再照合、DBと処理側の保証、優先度の保存条件を整理した。旧Runnerの同時置換、削除保留情報の再取得、DBの保存失敗の分類は、要件と照合版で未定義の通信項目を区別した。

## Follow-up

PRは未マージ。スレッドへの返信・解決操作は行っていない。確認時点で新しいコミットのPRワークフロー実行やステータス報告はなかった。実環境での復元試験とDB移行は今回の対象外。
