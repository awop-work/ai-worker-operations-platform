# Supervisor Impact のエラー整理

- Supervisor Impactの独自エラー生成を廃止し、標準の `Error` を使用した。Change Setへの変換に必要な失敗コードとフィールドは内部に保持し、スコープ・ノード・Map Versionごとの分類を維持した。
- 型検査、lint、Impact Map・Supervisor・Change Setの単体・メモリ内結合テスト36件、`git diff --check` が成功した。独立レビューで認可・状態・Version検証の具体的な回帰は見つからなかった。
- 実DBを使う検証は今回実行していない。
