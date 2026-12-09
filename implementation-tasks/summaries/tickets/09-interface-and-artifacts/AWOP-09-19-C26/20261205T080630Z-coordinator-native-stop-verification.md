# AWOP-09-19-C26 macOSの停止観測

- Worker: coordinator
- Attempt: 改訂7の受け入れ
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-05T08:06:30Z

## 検証

既存のRunner試験を同じローカルのバイナリで実行した。試験が起動した子の終了、TERMからKILLへの切替、観測できないときの停止保持、生存PIDがある場合の拒否を確認した。対象4件が通った。初期解析で観測できないときに再受領と結果送信を止める試験も1件通った。 [Worker報告](20261205T080425Z-slot-1-attempt-08.md)

## Findings

子孫の登録や子孫がいないという観測は試験で注入している。通常起動で、プロセス群を離れた子孫を含む停止の確定をRunnerが行えることは未検証。今回の受け入れは既存の局所試験と実装経路の確認を対象とする。

## 変更Path

なし。
