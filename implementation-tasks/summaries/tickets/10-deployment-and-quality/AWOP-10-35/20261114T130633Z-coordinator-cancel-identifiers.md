# Cancel・Finalizer の識別子検査

- Provider 権限、Cancel Review、Remote Cancel、Revert Evidence の同じ識別子形式を既存の共通検査へ統一した。各処理固有の秘密情報・URL の拒否とエラー分類は維持した。
- 変更前後 262,154 入力の比較、関連 Unit 92 件、専用一時スキーマの実 DB 9 件、対象型検査・Lint・差分検査が成功した。全体検証は継続する。
