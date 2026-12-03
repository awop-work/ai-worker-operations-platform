# Baseline Binding照合条件の整理

- 対象: Control PlaneのBaseline Draft Binding。Repository、Map Root、Map Versionの所属・状態・値の検査を、それぞれの確認内容ごとに整理した。
- `parseIdentifier`の入力エラー、保存値の不整合、古いMapの版競合と検査順は維持した。新しい公開APIや中継ファイルは追加していない。
- 変更前後の比較41ケースで結果、エラー分類、問い合わせ・プロパティ参照順、凍結状態の一致を確認。既存ユニットテスト12件、対象型検査、ESLint、差分チェックが成功。
- 実DBを含む横断検証は最終段階で実施する。対象ソースSHA-256: `f47d89f1eb0303628d05d980735ed5e92c80bb02a209f9d871007433e77917e3`。
