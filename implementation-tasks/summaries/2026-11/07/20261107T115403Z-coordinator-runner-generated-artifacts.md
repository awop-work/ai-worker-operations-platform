# Runnerの検証生成物整理

- Worker: Coordinator
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-07T11:54:03Z

過去のRunner検証でテスト用ディレクトリに生成された未追跡JavaScript 6,468件、29ディレクトリを、検証記録として共通基盤に移した。移動前にGit管理対象やJavaScript以外のファイルが含まれないこと、対象ファイルを開いているプロセスがないことを確認した。実装Sourceと既存のテストSourceは変更していない。

移動前後の全ファイルのSHA-256とサイズを照合し、すべて一致した。移動と照合に使ったTypeScriptの型検査も成功した。生成物の一覧と移動先は共通基盤の診断記録に保持している。
