# エラー名整理後の現行DB検証

- Worker: coordinator
- Outcome: local database groups passed; full Critical and formal acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T14:55:37Z

## 検証

- 現行ソースと一致する隔離コピーを使い、別々の専用PostgreSQL 16で既存DBゲートを実行した。Criticalは22ファイル中21ファイル107件、定期Cancelは3ファイル11件、定期Browserは5ファイル16件が成功し、各グループのfail／skip／cancel／todoは0。共通TAPガードもそれぞれ成功した。
- CancelとBrowserは現行CIが指定する生成済みテストと並列設定を使用した。Criticalは既存のソーステストを使い、合成Demo fixtureを除外した。
- 実行前後にControl PlaneとProtocolの対象入力を照合した。結合SHA-256はControl Plane `938064a4c889fa904c46fbecebcbca4b23480b388a50fce5f97d31db9b2195b2`、Protocol `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce`。外部通信とGit実行を制限し、所有する一時DBだけを終了した。

## 留保

- 合成Demo fixtureはGit commitを作るため未実行。Critical全22ファイルの成功とは扱わない。Hosted CIや正式受入を示す結果ではない。
