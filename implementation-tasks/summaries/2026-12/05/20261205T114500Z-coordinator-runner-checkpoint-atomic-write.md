# RunnerのJournal・Checkpoint保存互換

- Worker: Coordinator
- Attempt: `65386023-d470-4f6f-b1e1-b9851a3e5c75` の回収と局所検証
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-05T11:45:00Z

## 実行結果

旧版 `84ab9b8` の保存用データをもとに、現行の公開Rust APIでJournalの16条件とCheckpointの13条件が成功した。保存状態とIDの保持、チェックサムの改ざん拒否、破損・ファイル不在・読取失敗の区別を確認した。[Worker実行記録](20261205T114022Z-g2-runner-journal-checkpoint-file-behavior-slot-1-attempt-01.md)

## 変更Path

- 製品コードの変更なし。

## 検証

- 旧Checkpoint試験の部分書き込みと置換失敗を、同じ出力が期待される実ファイルの試験で補った。現行の `checkpoint.rs@2288f16a` と `legacy_codec.rs@51333bb6` を一時Rustハーネスに組み込んだ。試験専用プロセスのファイルサイズ上限で部分書き込みを起こし、通常ファイルの試験用属性で既存チェックポイントへの置換を拒否させた。両ケースで保存は失敗し、前回のバイト列とチェックサムは一致した。一時ファイルは残らず、制約解除後に再保存できた。
- 先に成功したCLI状態管理12件は再実行していない。今回の実行条件には旧APIのProxyや診断文言、VMや署名済みRunnerの復旧処理を含めていない。

## Follow-up

- 保存ファイルの互換を確認した。R1の復旧待ち中のFinalizer報告権限とR7のプロセス停止は各項目で追う。
