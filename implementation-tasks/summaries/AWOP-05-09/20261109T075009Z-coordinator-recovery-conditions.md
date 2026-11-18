# Runner 再接続と Checkpoint の判定整理

- 対象: AWOP-05-09、Runner。
- 再接続時の Worktree・実行権限・Session・世代・Checkpoint の長い複合条件を個別の判定に整理し、既存の判定順と安全停止を維持した。Checkpoint のファイル操作確認と Finalizer 許可確認も同じ範囲で整理した。
- 変更前後の判定 1,266 通り、Checkpoint／Finalizer の判定 50 通りとプロパティ参照順が一致した。Runner の型検査、関連テスト 41 件、差分チェックが成功した。
- 独立レビューで今回の変更による具体的な回帰は見つからなかった。実 Git と最終統合検証は未実施。コミット・PR 作成は行っていない。
