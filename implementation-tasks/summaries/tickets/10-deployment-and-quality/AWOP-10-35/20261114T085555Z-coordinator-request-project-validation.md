# Request と Project の入力判定整理

- 対象: Control Plane の Request Plan 制御と Project Context。
- 内容: Protocol が提供する既存の型判定を直接使い、入力不正を判定するために Protocol の例外を発生・捕捉していた経路を整理した。無効な Context、ID、Restore Generation の拒否結果と失敗順序を維持した。無効な Proxy は安全に拒否する。
- 検証: Protocol の旧 parse と型判定を 395,277 ケースで比較して一致。Control Plane テストの型検査・ビルド、Request の Unit 100 件、Project 認可境界の Unit 31 件、対象 ESLint、差分チェックが成功。
- 未完了: リファクタリング全体の最終検証・受入と Hosted CI はこの記録の対象外。
