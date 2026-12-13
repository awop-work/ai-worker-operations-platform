# 詳細設計書のER図とテーブル定義

- Worker `coordinator`
- Attempt 手動記録（20261212T173649Z）
- Outcome `completed`
- Execution Repository `spec`
- Updated At 2026-12-12T17:36:49Z

## 実行結果

全体図、11分野の物理ER図35枚、改善提案と報告の論理ER図2枚を収録した。既存の物理ER図4枚は維持した。Markdown、HTML、PDFで、機能別の図から各表の定義と参照先へ移れる。

## 変更Path

- `README.md`、`detailed-design/README.md`
- `detailed-design/database/README.md`、`detailed-design/database/tables.md`
- `detailed-design/diagrams/` の全体図1枚、物理ER図31枚、論理ER図2枚
- `detailed-design/awop-detailed-design-release-2.html`、`detailed-design/awop-detailed-design-release-2.pdf`

## 検証

- Control Plane `82266bea7c` の移行SQL 81件を空のメモリ上のPGliteに順次適用した。全84表、1,120列、外部キー305本、索引349本、チェック制約422件、トリガー8件を付録Aと照合した。
- 機能別の図で全84表を確認した。全体図を含む関係線119本について、参照先と両端の多重度を照合した。作図・検査に使った一時コードの型検査を通過した。
- Markdown 9ファイルの内部リンク1,456件と移行SQLへの参照134件をローカルで確認した。変更したテキストの空白検査と `git diff --check` を通過した。
- 外部通信を遮断したChromiumでHTMLの検索、図の拡大、端末幅に応じた表示を確認した。A4のPDF全174ページを描画した。内部リンク1,364件の移動先と、HTMLから印刷した版との本文の一致を全ページで確認した。

## Findings

付録Aは全外部キーを掲載し、機能別の図は107種類の外部キーを抜粋した。要件15・16の改善提案とお問い合わせについては、確認したSQLに専用の表がないため、業務上の対応を論理ER図にした。稼働中のDBへの適用状況は未確認。

## Follow-up

ローカルの文書に反映した。コミット、Push、PRの更新は行っていない。
