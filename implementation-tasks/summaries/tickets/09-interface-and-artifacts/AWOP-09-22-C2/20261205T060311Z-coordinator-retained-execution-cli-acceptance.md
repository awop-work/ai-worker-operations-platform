# AWOP-09-22-C2 既存実行が残る場合のCLI受領・再開を確認

- Worker: coordinator
- Attempt: 手動検証
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-05T06:03:11Z

## 実行結果

Checkpointがない場合、RunnerはCLIの受領・再開で既存実行とJournalの確認を終えてから送信する。実行サービスで旧Executionを保持したまま、両操作がHTTP送信前に止まることを確認した。[Workerの報告](20261205T055924Z-slot-1-attempt-04.md)

## 検証

- 対象は `runtime/task_cli.rs` の `c5397eab` と `runtime/execution.rs` の `86309099`。CLI単独の試験と差分検査が成功した。
- 制限下の初回実行では対象外の作業場所へのJournal書き込みが失敗した。Runnerの作業領域を使うオフライン実行では、旧Execution、Journal、受領・再開、Checkpointと後処理を含む19件がすべて成功した。Workerは保存済みCLI結果の再送試験1件も確認した。

## Follow-up

常駐サービスの再接続時に未確認の外部操作を再照合する作業と、配布版の検証は残る。
