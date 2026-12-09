# AWOP-09-21-C3 初回の会話結果と再送の状態順序

- Worker: coordinator
- Attempt: 手動確認
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-05T06:28:01Z

## 実行結果

CodexとClaudeの承認済み計画から、検証を通った状態データのキー順をJournal、初回送信、再送まで保持する。出力ポリシーと一致しない状態や重複キーを拒否し、上書き前の値が送信に残らないことを確認した。重複キーを含む既存のJournalは復旧が必要。[Workerの報告](20261205T062519Z-slot-1-attempt-03.md)

## 検証

- WorkerのRunner対象試験は47件成功、2件ignore。Coordinatorは新規生成から再送までの試験、旧ダイジェストとの照合、セッションと所有条件を確認する既存試験を合わせて4件再実行し、すべて成功した。
- 実際のControl Planeのダイジェスト実装 `3a30b28d` と固定Protocol `37b6880` を使い、Runnerの合成Journalから3件を比較した。同じ計画を返すClaudeの2形式は旧TypeScriptのダイジェストと一致し、別のリポジトリ・タスクの結果は別のダイジェストになった。同じ計画のCodexについてはRunnerの初回送信と再送で同じ結果を確認した。
- Runnerの対象差分検査が成功した。

## Follow-up

現在の署名済みRunnerとStagingでの受入は未実施。下流の保存形式で不対のUTF-16を保持できることは、この検証では確認していない。
