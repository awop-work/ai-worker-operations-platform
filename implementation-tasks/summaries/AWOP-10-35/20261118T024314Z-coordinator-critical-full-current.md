# 現行入力の Critical DB 全件確認

- Worker: coordinator
- Outcome: 検証成功。各タスクの正式受入は別途判定。
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-18T02:43:14Z

## 検証

- 現行 CI の Critical DB 一覧22ファイルを、現行 Control Plane と Protocol の入力に一致する隔離コピーで実行した。108件すべて成功し、失敗・skip・cancel・todoは0。共通のTAP guardも成功した。
- 現行migrationを適用した専有PostgreSQL 16をloopbackに限定して使用し、終了後に専有コンテナの削除を確認した。Demo fixtureは利用者が許可した固定内容のテスト用commitを一時リポジトリ内に1件作り、終了時に削除した。製品リポジトリのGit履歴は変更していない。
- 最初の全件実行は、隔離コピーでのDemo CLIビルドにimport書き換え工程が抜け、Demoの1件がモジュール解決に失敗した。他の107件は成功した。CIで指定される書き換え工程を追加し、全22ファイルを再実行して上記の結果を得た。製品コードは変更していない。
- 実行前後の入力fingerprintはControl Plane `3bf9517906236b94e1b5ead4596e9b334aa02bbd61ef6932fcd8544d6c1371b5`、Protocol `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce`。TAPのSHA-256は `ee3d3b693690ba56bed582f3c338cdb94247fd585b693f7688fbf8c09b81a900`。

## 留保

- これはCoordinatorによるローカルDB実行であり、Hosted CI、scheduled gate、実ブラウザE2E、各実装タスクの受入を示すものではない。
