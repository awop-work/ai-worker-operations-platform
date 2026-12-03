# C15のR4テスト比較

- Worker: coordinator
- Outcome: partial
- Execution Repository: control-plane、spec
- Updated At: 2026-11-16T19:17:20Z

## 比較結果

- 独立レビュー時のR4テストSHA-256 b8fa2fea755c5aafe5d1d63330e457e1b3e9e3cfccf51f9b818c2e9c7bdd7b20と、現行SHA-256 2be08e9b63ae8bd37fbf2c4763b33de5cd8755cf4e9f26c1e9885a94a332a1d7の実ファイルを比較した。
- 差分はTask Transportエラー判定のimport、同じ判定を使う2箇所のassertion、fixtureのprincipal存在確認1箇所だった。その他のR4テスト本文は一致した。
- 現行WAITING／R4の2ファイルは、所有したPostgreSQL 16で18件が成功した際の結合SHA-256と一致する。実行と照合はCoordinatorが行い、レビュー担当者の実行とは区別する。詳細は同日の受入再開Summaryを参照する。

## 残る作業

- 追加された入力照合と現行のレビュー対象を確認し、独立レビューの報告を受け入れる。
