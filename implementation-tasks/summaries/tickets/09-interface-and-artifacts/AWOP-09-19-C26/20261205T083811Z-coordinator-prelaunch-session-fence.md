# AWOP-09-19-C26 解析開始前に失ったセッションの扱い

- Worker: coordinator
- Attempt: 改訂8の受け入れ
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-05T08:38:11Z

## 実行結果

新規に受領した命令について、解析処理を一度も呼び出す前にセッションの失効を確認した場合は、同じIDで `SAFE_STOPPED/RESULT_UNCERTAIN` をJournalに保存する。失効したセッションからの送信は行わず、認証済みの再発行で保存済み結果を送る。 [Worker報告](20261205T083811Z-slot-2-attempt-09.md)

## 変更Path

- `crates/awop-runner/src/analysis/transport.rs`（`fa12dd8`）

## 検証

- Workerの対象試験1件で、解析起動、下書き、結果送信が各0件のまま結果を保存し、認証済みの新セッションでのみ保存結果を1件送ることを確認した。
- Coordinatorは同じソースのローカル試験で、開始済みの子孫を観測できない場合に停止状態を維持することを確認した。対象1件と差分検査が通った。

## Follow-up

実行中・再起動後の実プロセス停止確認と署名済み配布版の受け入れは残る。
