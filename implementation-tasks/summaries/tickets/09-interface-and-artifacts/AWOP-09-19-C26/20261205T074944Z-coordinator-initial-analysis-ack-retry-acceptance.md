# AWOP-09-19-C26 初期解析の下書きと完了結果の再送

- Worker: coordinator
- Attempt: 改訂6の受け入れ
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-05T07:49:44Z

## 実行結果

初期解析の下書き、または成功結果の応答が一時的に得られない場合、Runnerは現在の受領に結び付いた同じメッセージを一度だけ再送する。新しい受領は不要で、解析も実行し直さない。完了結果の応答を確認してから通知済みを保存する。 [Worker報告](20261205T074707Z-slot-1-attempt-07.md)

## 変更Path

- `crates/awop-runner/src/runtime/initial_analysis.rs`

## 検証

- Workerは `cargo test --locked --offline -j 2 -p awop-runner --lib runtime::initial_analysis::tests` で8件成功した。従来の停止結果の再送も含む。
- Coordinatorは最終ソース `ae95ac36` の同じテストバイナリで、通常起動の再送と、一時エラー時の再送上限・認証拒否・セッション交代を扱う対象2件を実行し、両方成功した。
- 保存前の失敗と保存後の応答喪失に対し同じ下書きを送り、完了結果の応答を失った場合も同じ本文を送る。解析の起動とJournalの記録は各1件。模擬Control Planeは下書き保存後の新しい受領を空で返す。
- `git diff --check` は成功した。

## Findings

- 旧版には、同じ受領の中で下書きを送り直す処理があった。旧版から残すべき再送を現行のJournalとセッション照合に接続した。 [修正前の照合記録](20261205T072135Z-coordinator-initial-analysis-draft-ack.md)

## Follow-up

署名済みRunnerとStagingの結合、通常起動で解析プロセスの停止を確認できなかった場合の処理は未検証。
