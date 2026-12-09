# g1-runner-ci-workflow-replay-review 実行Summary

- Task: g1-runner-ci-workflow-replay-review
- Worker: slot-1
- Attempt: 4675c4d1-2f81-4ec5-9f13-d071ac7d8e08
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-06T02:00:55.414Z

## 実行結果

ソース上の結果再送、Worktree、Checkpoint関連経路を確認した。CI 47590574531の失敗assertとCoordinator routingの観測内容が提示されていないため、失敗原因の確定と必要な修正の選定はできない。

## 変更Path

- なし

## 検証

- ソース照合: 指定された読み取り範囲を確認。テスト実行や外部サービス接続は行っていない。

## Findings

- 報告（未検証）: 観測事実: tests/integration/git-checkpoint-fixture.ts:13 はローカルの小さなGit baselineを作成し、各テストに独立した浅いcloneを渡す。対象試験は main と remote tracking ref を用意し、src/repository/task-worktree-lifecycle.ts:415 のgit worktree addを経てWorktreeを作る。試験のfixture名はCheckpointを含むが、この結果再送ケース自体はCheckpointコマンドを発行せず、Checkpoint writerも設定していない。
- 報告（未検証）: 観測事実: tests/integration/awop-04-13-runner-workflow.test.ts:83 では最初の結果送信に503を返し、2回目の送信後に別operationをclaimする。期待値は process starts 2回、send 3回、最初の2送信が同一であること（同ファイル:143）。src/execution/runner-task-ingress.ts:280 の同一operation経路は既存promiseを再利用する。Journal経由の永続replay分岐は同ファイル:415以降にあるが、このケースで再起動後のJournal replayが実際に通ったとはソースだけからは言えない。
- 報告（未検証）: 観測事実: Workflow Hostは実行前後にWorktreeの内容と境界を検証し、結果channelを読み取る（src/runtime/task-workflow-host.ts:182、:334、:365）。実行はVALIDATION driverを子プロセスとして起動する。src/execution/task-execution.ts:419 は試験で設定された1000msのexecution timeoutを使用するため、負荷によるタイムアウトは調査対象となるが、CIで実際に発生した証拠はない。
- 報告（未検証）: 観測事実: Checkpoint receiptが存在する結果に限り、src/execution/runner-task-ingress.ts:311、:497 が復元を試みる。今回の再送ケースにこの経路を結び付ける証拠はない。
- 報告（未検証）: 提案: CIで失敗したassert、期待値と実測値、試験名、同assertに付くclaims・sends・lastの値を確認してから原因を分類する。タイムアウトが確認された場合は、製品条件を緩和せず、試験専用の実行時間設定と対象の再送結合試験を検討する。送信内容や起動回数の不一致なら、同一operationの再利用とJournal replayをそれぞれ検証する。現時点ではいずれの修正も確定できない。

## Follow-up

- Coordinator routingに記録されたCI 47590574531の対象試験名、失敗assertの位置、期待値・実測値、関連する失敗理由を提示してください。
