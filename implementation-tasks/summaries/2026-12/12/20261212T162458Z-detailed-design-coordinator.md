# 第2リリースの詳細設計書を5分野に整理

- Worker `coordinator`
- Attempt 手動記録（20261212T162458Z）
- Outcome `completed`（設計資料の作成）
- Execution Repository `spec`
- Updated At 2026-12-12T16:24:58Z

## 実行結果

第2リリースの画面、データベース、API、シーケンス、インフラの詳細設計を作成した。チケットの受領を各章で追えるようにし、現行の定義と第2リリースの設計を区別した。基本設計書、要件、製品コード、既存PRは変更していない。

## 変更Path

- [ドキュメント一覧](../../../../README.md#ドキュメント一覧)と[詳細設計の目次](../../../../detailed-design/README.md)、各章、図、HTML版とPDF版
- [テーブル定義一覧](../../../../detailed-design/database/tables.md)と[操作別API一覧](../../../../detailed-design/api/operations.md)

## 検証

- `git diff --check` を通過。新規ファイルを含め、READMEと設計Markdownの参照481件、見出し、表の列数、全角スペースの有無を確認した。
- `tsc --noEmit` とNode.jsで一時作成した検査処理を確認。Control Plane `82266bea7c` の `prisma/migrations` のSQL 81件から84テーブル、1,120列を照合。Protocol `c0fc610e8a` の `openapi/browser.yaml` と `openapi/runner.yaml` で重複を除く97操作を確認した。
- 外部通信を遮断したブラウザで目次、検索、図の拡大、各画面幅、印刷を確認。14図の文字と矢印を検査した。PDFは `pdftoppm` と `pypdf` でA4全28ページの表示、ページ番号と内部リンク75件を確認した。

## Findings

照合したProtocolの `schemas/browser/task.schema.json` では、担当変更の入力は `expectedVersion` と `assigneeUserId` に限られる。複数台から選んだRunnerの送信方法はこの入力では確認できない。実環境への適用と製品の動作は文書作成の対象外で、DBや外部サービスに接続していない。

## Follow-up

受領の通信契約を具体化する際は、[実行先の選択](../../../../requirements/06-task-assignment.md#96-実行先の選択)と、対象版のWeb・Protocol・Control PlaneでRunnerを特定し直す方法を照合する。
