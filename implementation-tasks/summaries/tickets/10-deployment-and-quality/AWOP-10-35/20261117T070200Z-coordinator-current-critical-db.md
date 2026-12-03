# 現行入力の重要DBテスト

- Worker: coordinator
- Outcome: local Critical subset passed; formal acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17

## 検証結果

- Baseline入力の整理と既存テストの修正を反映した現在のControl Plane入力で、CI定義のCritical DBテスト22ファイル中21ファイルを、専用の移行済みPostgreSQL 16に対して実行した。107件が成功し、fail、skip、cancel、todoは0。共通TAPガードも成功した。
- 実行前後のControl Planeのsrc、prisma、tests、scripts、.githubを含む結合SHA-256は `1a4445035f767db19b0a831f81900516ff687d39a78a495ffa8fb1c2781375e2`、Protocolの対象入力は `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce` で、隔離コピーと実Repositoryが一致した。
- DBリセット用ツールは隔離コピーで再ビルドした。使用したDBは検証専用の一時コンテナで、所有ラベルを確認して終了した。テストプロセスは専用DB以外への通信を制限し、Git実行も禁止した。

## 留保

- Demo fixtureの1ファイルはテスト中にGit commitを作るため実行していない。この結果をCritical全22ファイルの成功やHosted CIの成功とは扱わない。
