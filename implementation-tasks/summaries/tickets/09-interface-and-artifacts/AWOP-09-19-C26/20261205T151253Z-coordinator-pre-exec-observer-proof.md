# AWOP-09-19-C26 Supervisor起動前のプロセス観測

- Worker: Coordinator
- Attempt: Rustの通常の子プロセス起動で起動前に観測を登録
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T15:12:53Z

## 実行結果

Rustの `Command::spawn` と `pre_exec` を使い、起動対象の子が `exec` する前に、親がそのPIDをmacOSの `kqueue` に登録できた。登録完了の応答を子が受け取るまで実行を待機させた。実行後に終了させ、子が生成されたかを、終了イベントと一緒に既存のプロセスグループ確認へ使える見込みを得た。

## 変更Path

- 製品ソースの変更なし。

## 検証

- 一時Rust実行で合成プロセスを各8回確認した。子生成なしは8回とも `NOTE_EXEC` と `NOTE_EXIT` があり、`NOTE_FORK` はなかった。`/usr/bin/true` を起動した条件は8回とも `NOTE_FORK` があった。監視の応答が失敗した対照では8回とも本体の実行に進まなかった。起動したプロセスは全て終了・回収した。

## Findings

- 子生成を検出した場合、その子孫が消滅したかまでは分からない。観測を開始できなかった場合も停止確認の根拠は得られない。実AI CLIは接続していない。[macOSでの比較](20261205T145837Z-coordinator-macos-child-spawn-observation.md)

## Follow-up

- 任意のAI Supervisorの通常起動でこの観測を使い、子生成がなかったことと所有プロセスの終了を両方確認できた場合だけ、停止済みとして扱う。子生成がある場合の子孫の確認は別途残る。
