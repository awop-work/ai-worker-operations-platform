# 現行ソースのBrowser API・Map承認DB検証

- Worker: coordinator
- Outcome: local database validation passed; formal acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T14:11:07Z

## 検証

- 現行ソースの隔離コピーと移行済みの専用PostgreSQL 16を使用し、Browser operationsの既存5ファイル16件とMap承認Gateの既存1ファイル2件をまとめて実行した。18件すべて成功し、fail／skip／cancel／todoは0。共通TAPガードも成功した。
- 対象はRequest Contract、Human Gate Browser API・Composition・Actor Context、Project Runner Settings、Map承認のversion・競合・rollbackである。
- 実行前後にControl Planeのsrc、prisma、tests、scripts、.githubとProtocolの対象ソースを照合し、実Repositoryと隔離コピーが一致した。結合SHA-256はControl Planeが `0a3f6927abd07c3c416ead313fd5f692ecbf002160af46f27b5b67bbf10939d9`、Protocolが `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce`。
- テストからの通信は専用DBに限定し、GitとDockerの実行を禁止した。作成したDBコンテナは所有ラベルを確認して終了した。

## 留保

- これはAPIと永続化を通す実DBテストであり、実サーバーを通すブラウザE2E、Critical全体、Hosted CIまたは正式受入の成功を示すものではない。
