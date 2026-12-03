# Runnerタスク監視・状態照合の条件整理

- タスク監視の通知選択、表示状態、Project・Task・Execution・Sessionの照合を整理した。保存済み待機通知、workflow source、worker resultの状態・識別子・重複確認も個別化し、短絡評価とstale時の結果を保持した。
- 型検査、テストコンパイル、ローカルIPCを含む関連テスト115件、diff checkが成功。独立レビューで具体的な動作差は確認されなかった。最初のsandbox実行ではIPCソケット作成が拒否され、必要な権限での再実行は成功した。
