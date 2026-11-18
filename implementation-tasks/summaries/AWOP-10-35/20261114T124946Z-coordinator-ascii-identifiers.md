# Request と Dashboard の識別子検査

- Request 会話の識別子と Dashboard のコードを、長さ上限を保って既存の ASCII 識別子検査へ統一した。Dashboard の機密情報除外は維持した。
- 変更前後 262,155 入力の比較、関連ユニットテスト、専用一時スキーマの Request 実 DB テスト 150 件、対象型検査・Lint・差分検査が成功した。全体型検査と横断検証は継続する。
