# 第2リリースの詳細設計書の分冊と操作別索引

- Worker `coordinator`
- Attempt 手動記録（20261212T181753Z）
- Outcome `completed`
- Execution Repository `spec`
- Updated At 2026-12-12T18:17:53Z

## 実行結果

画面、データベース、API、シーケンス、インフラの5冊をMarkdown、HTML、PDFで整えた。従来の一冊版の入口を分冊案内にし、14分野の操作から関連する各冊のページを引けるようにした。画面と操作を27項目、シーケンス図を30件に整理し、業務上の保存条件と入出力を既存の物理定義・通信契約と区別した。

## 変更Path

- `README.md`、`detailed-design/README.md`、`detailed-design/awop-detailed-design-release-2.html` と同名のPDF
- `detailed-design/` の `ui/`、`database/`、`api/`、`sequence/`、`infrastructure/` 配下の各READMEと分冊のHTML・PDF
- `detailed-design/diagrams/` の画面配置例28枚と追加のシーケンス図24枚

## 検証

- `awop-ops` から文書を検査。Markdown 9ファイルの内部リンク2,601件と分冊案内のHTMLリンク108件を確認した。作成・検査用の一時コードの型検査、対象テキストの空白検査と `git diff --check` を通過した。
- ローカルのChromiumで5冊のHTMLを幅320、390、768、1,440ピクセルで検査し、目次、検索、文字サイズ、図の拡大と復帰を確認した。外部通信は行っていない。
- 各冊のPDFは順に37、167、57、33、6ページ。分冊案内の2ページと合わせて全302ページを描画し、5冊の見出し、ページ番号と内部リンク1,859件の行き先を照合した。DB付録の84表、1,120列、外部キー305本とAPI付録の97操作のID・メソッド・パスを確認した。

## Findings

物理定義はControl Plane `82266bea7c` の移行SQL、通信契約はProtocol `c0fc610e8a` のOpenAPIに基づく。照合版にない第2リリースの条件を新しい表や通信項目として確定していない。インフラ設計書は本文を維持した。稼働環境の動作は検査対象外。

## Follow-up

セキュリティと認証認可、バッチ・ジョブ・通知、ログ・監視・エラー処理、性能と容量の追加判断は保留。ローカルの文書に反映し、コミット、Push、PRの更新は行っていない。
