# Runner復旧・取消・リソース条件の整理

- Checkpoint復旧時のJournal、停止状態、Task・Execution・Session・Restore Generationの照合を個別化した。取消BindingとリソースGateの入力・所有・状態検証も同様に整理した。失敗時の停止、continue、returnと評価順序を保持した。
- 正常停止、Checkpoint完了、不正状態、保持リソースの有無を確認するテストを追加。型検査、テストコンパイル、関連テスト50件、diff checkが成功した。独立レビューで具体的な動作差は確認されなかった。
- 実Gitを使うCheckpoint統合テストは今回実行していない。
