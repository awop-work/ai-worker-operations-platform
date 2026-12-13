# データベース設計書の再構成とテーブル定義書の分冊

- Worker `coordinator`
- Attempt 手動記録（20261212T184309Z）
- Outcome `completed`
- Execution Repository `spec`
- Updated At 2026-12-12T18:43:09Z

## 実行結果

データベース設計書は概要、方針、ER図の読み方、全体図、機能別ER図、整合性・排他制御、保持・削除の7章に整理した。画面や操作の重複説明を省き、全体図、物理ER図35枚と論理ER図2枚を維持した。PDFは本冊51ページ、別冊のテーブル定義書107ページ。既存のMarkdownの表定義とアンカーを維持し、HTMLで対応する図と表を相互参照できるようにした。

## 変更Path

- `detailed-design/database/` の本冊と別冊のMarkdown・HTML・PDF、`detailed-design/diagrams/er-overview.svg` の参照先表記
- `README.md`、`detailed-design/README.md`、分冊案内のHTML・PDF
- `detailed-design/ui/`、`detailed-design/api/`、`detailed-design/sequence/` のDB参照先とページ番号

## 検証

- `awop-ops` から文書検査を実施。Markdown 9ファイルの内部リンク2,385件、HTMLの別冊間を含む参照、分冊案内のリンク111件を確認。全84表で定義からER図とその逆の対応を照合した。
- 外部通信を遮断したローカルのChromiumで画面幅320、390、768、1,440ピクセルの表示、検索、目次、図の拡大とSQL定義の展開を確認。チェック制約422件、トリガー8件を含む定義を照合した。
- 変更した冊子と分冊案内のPDF計287ページを描画した。内部リンク1,398件、1,120列と外部キー305本、APIの97操作を照合。一時コードの型検査、対象テキストの空白検査と `git diff --check` を通過した。

## Findings

物理定義の参照元はControl Plane `82266bea7c`。列とキー、索引、CHECK・トリガーの件数は印刷版でも確認できる。制約のSQL定義はMarkdownとHTMLで表ごとに展開する。稼働環境への適用状況とアプリの動作は検査範囲外。

## Follow-up

ローカルの資料に反映済み。コミット、Push、PR更新は行っていない。
