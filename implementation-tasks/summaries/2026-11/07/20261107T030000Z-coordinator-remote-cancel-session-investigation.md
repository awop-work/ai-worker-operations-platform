# Remote CancelのSession切替調査

- Worker: Coordinator
- Outcome: partial（既存経路の問題を再現。修正・正式判定は未了）
- Execution Repository: runner
- Updated At: 2026-11-07T03:00:00Z

Binding保存の独立レビューから、Remote CancelのSession照合と非同期claimの間にある既存の競合を調査した。現在の変更差分には、このclaimからFinalizerを呼ぶ処理の変更は含まれない。

実際のRunner Session、Remote Cancel loop、Finalizer、Journalを組み合わせ、claim応答中に切断・再接続・Generation変更を起こす3条件と通常1条件を確認した。4条件すべてでFinalizerがPR Close用の呼び出しへ到達した。HTTPと外部Processの実行先は模擬し、実際のGitHub操作や外部接続はしていない。別の模擬Finalizer検証では、pending処理中に同じ切替が起きた場合にも呼び出しが進んだ。

この結果は旧Sessionの処理が外部操作用Portへ到達し得ることを示すが、実サービスへの操作が起きた証拠ではない。Jevの要求違反評価は確定しておらず、修正は行っていない。Worktree候補がこの競合を新設したことも確認されていない。

追加で、模擬した外部操作Portがローカルのテスト用子Processを実際に起動する形でも、通常・切断・再接続・Generation変更の4条件を確認した。4条件ともテスト用のClose処理が実行された。実際のGitHub CLIや外部サービスには接続していない。
