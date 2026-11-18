# Runner Worktreeの候補整理

- Worker: Coordinator
- Outcome: partial（直接反映済み。最終横断検証・正式受入待ち）
- Execution Repository: runner
- Updated At: 2026-11-07T02:48:00Z

Worktreeの独自Lifecycle Errorと中継処理を既存の検証結果と組み込みErrorへ整理し、Binding公開前のTask／Project／Repository／発行元確認と、公開後のSession／Generation確認を組み合わせた。すでに開始されたBinding保存の取消しは主張していない。検証計画のJev評価が未確定のため、確認を経て直接反映した。

候補の製品型検査とテスト全体の型検査・コンパイルが成功した。対象Unit・ローカルEntrypoint Integration 81件、実Gitを使うCheckpoint・Workflow等9件、Session切断・再接続等4件と手動統合1件が成功した。実Gitのテストは既存のローカル履歴を使い、Commit・Push・外部接続を行っていない。候補と現行入力を比較し、製品・テストの差は候補の17ファイルだけであることを確認した。

追加で、Checkpoint、Workflow、Finalizerの既存Unit 137件と、Session・本番構成のUnit 38件が成功した。GitやPRへの書き込みは模擬Portで確認した。

実際のBinding source／storeを組み込んだWorkflow Probeでも、成功・失敗の2件が成功した。HTTPとOS境界は模擬した。

反映直前に17ファイルの変更前Hashとパッチを照合し、反映後に全ファイルの変更後Hashと`git diff --check`を確認した。独立レビュー報告は受け入れたが、実装Taskの正式受入は未了。

通常の手動統合テスト本体は、fixtureがCommitとPushを行うため未実行。既存ローカル履歴を使うProbeで同じRunner入口・Worktree・Binding・検証器・再送を確認した。Browser、実macOS VM、署名済み配布、Hosted CIは未検証。
