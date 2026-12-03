# Map承認Gateの実DB確認

- Worker: coordinator
- Outcome: local database validation passed; formal acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T07:18:30Z

## 検証結果

- 現行のMap承認Gateテストを、専用の移行済みPostgreSQL 16で実行し、2件が成功した。fail、skip、cancel、todoは0で、共通TAPガードも成功した。
- テストはChange Set保存と古いMap Versionの拒否、Gate再提出履歴、同時更新時の競合、および失敗したトランザクションのロールバックを確認する。
- 実行前後のControl Planeのsrc、prisma、tests、scripts、.githubを含む結合SHA-256は `1a4445035f767db19b0a831f81900516ff687d39a78a495ffa8fb1c2781375e2`、Protocolの対象入力は `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce` で、隔離コピーと実Repositoryが一致した。
- 使用したDBは検証専用の一時コンテナで、所有ラベルを確認して終了した。テストプロセスは専用DB以外への通信を制限し、Git実行も禁止した。

## 留保

- これはGateと永続化の実DB確認であり、画面から実サーバーまでを通したE2EテストやHosted CIの成功を示すものではない。
