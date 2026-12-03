# 現行ソースの重要DB・固定Demo検証

- Worker: coordinator
- Outcome: local database checks passed; complete Critical job and formal acceptance pending
- Execution Repository: control-plane、protocol、demo
- Updated At: 2026-11-17T14:12:49Z

## 検証

- 現行Control PlaneとProtocolの隔離コピーを使い、CI定義のCritical DB 22ファイル中21ファイルを、専用の移行済みPostgreSQL 16で実行した。107件が成功し、fail／skip／cancel／todoは0。共通TAPガードも成功した。
- 既存の固定Demoを読み取り、正式Demoの初期解析からProject作成・製品フローまでを、別の専用PostgreSQL 16で検証した。固定Commit `504a6944aec65b5cf4e03c5cf47ed052c132bc58` と既存checkoutの変更がないことを前後で確認し、既存テスト1件が成功、skipは0。Git履歴の作成・変更は行っていない。
- 各実行のControl Plane入力は `0a3f6927abd07c3c416ead313fd5f692ecbf002160af46f27b5b67bbf10939d9`、Protocol入力は `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce`。実行前後に対象ソースと隔離コピーの一致を確認した。外部通信を制限し、所有するDBコンテナのみ終了した。

## 留保

- CIが指定する合成Demo fixtureは、テスト中にGit commitを作るため未実行。固定Demoの製品フローはその代替となる実行結果だが、合成fixtureと同一ではなく、Critical全22ファイル成功とは扱わない。
- Hosted CIと正式受入は別途確認が必要。
