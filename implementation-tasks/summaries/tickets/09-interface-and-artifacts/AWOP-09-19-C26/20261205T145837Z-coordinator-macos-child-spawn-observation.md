# AWOP-09-19-C26 macOSでの子プロセス生成の観測

- Worker: Coordinator
- Attempt: forkとposix_spawnの比較
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T14:58:37Z

## 実行結果

合成した親プロセスを待機させ、そのPIDにmacOSの `NOTE_FORK` と `NOTE_EXIT` を登録してから処理を開始した。子を1つ生成した親は、`fork` と `posix_spawn` の両方で生成が検出された。

## 変更Path

- 製品コードと試験コードの変更なし。

## 検証

- 子生成なし、`fork`、`posix_spawn` の3条件をそれぞれ8回実行した。`NOTE_FORK` の観測は順に0、8、8回。`NOTE_EXIT` は全24回。全プロセスの終了を回収した。

## Findings

- 登録前に対象を待機させられる場合は、直接の子を1つでも生成したかを観測できる。子孫のPIDや、その消滅はこの通知から分からない。[前回の子孫追跡確認](20261205T144855Z-coordinator-supervisor-process-observability.md)

## Follow-up

- 任意のAI Supervisorが提案生成中に子プロセスを作るかを、外部サービスへの接続や利用者の実認証情報を使わない環境で確認する。
