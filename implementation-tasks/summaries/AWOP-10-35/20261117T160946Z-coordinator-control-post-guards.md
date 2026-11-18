# 条件整理後のControl Plane横断検証

- Worker: coordinator
- Outcome: local checks completed with stated exclusions; formal acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T16:09:46Z

## 検証

- 変更後の隔離コピーでRepository向けの既存コンパイルとNext.js本番ビルドが成功した。
- 現行CIのCritical DB 22ファイルからGit commitを作るDemo fixture 1ファイルを除いた21ファイルを、専用PostgreSQL 16で実行した。107件成功、fail／skip／cancel／todoは0。共通TAPガードも成功した。
- 通常テスト収集からGit履歴を作る3ファイルを除いた362ファイルを実行し、3,217件中2,897件が成功、fail／cancel／todoは0、320件がskipだった。通常CIが別Gateへ分けるDBテストは含まない。
- 最初の通常テストでは、隔離コピーにstaging設定と文書が不足し3件が失敗した。必要な15ファイルを現行Repositoryから補い、該当3ファイルの23件が成功した後、上記の通常テストを再実行した。補った入力も実行前後に現行Repositoryとの内容一致を確認した。
- 実行前後の対象入力の結合SHA-256はControl Plane `bc90cdb9ad462af6ada071d50121e0f189eb77db9c01e4323e0fe6d38a2a261f`、Protocol `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce`。外部通信とGit実行を制限し、所有する一時DBだけを終了した。

## 留保

- Git操作を必要とする3ファイル、合成Demo fixture、Mapの実Git E2Eを成功に含めない。Hosted CIや正式受入を示す結果ではない。
