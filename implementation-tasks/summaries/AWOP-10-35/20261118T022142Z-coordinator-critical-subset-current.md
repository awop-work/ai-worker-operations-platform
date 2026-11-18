# 重要DBテスト21ファイルの現行入力確認

- Worker: coordinator
- Outcome: scoped database regression passed; complete gate and acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-18T02:21:42Z

## 検証

- 前回21ファイルの一括実行で不足していたDBリセットCLIを隔離コピーに準備し、現行Critical一覧から合成Demo fixtureを除く21ファイルを、移行済みの専用PostgreSQL 16でまとめて再実行した。
- 107件すべて成功、失敗・skip・中断・todoは0。共通TAPガードも成功し、専用コンテナは所有ラベルを確認して終了した。前回失敗した終了処理も今回の一括実行で成功した。
- 実行前後のControl Plane入力は `3bf9517906236b94e1b5ead4596e9b334aa02bbd61ef6932fcd8544d6c1371b5`、Protocol入力は `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce`。現行ソースと検証コピーの対象入力を照合した。

## 留保

- 合成Demo fixtureはテスト内で一時Gitリポジトリのcommitを作成するため、この実行から除いた。22ファイル全体のCritical成功、Hosted CI、正式受入を示すものではない。
