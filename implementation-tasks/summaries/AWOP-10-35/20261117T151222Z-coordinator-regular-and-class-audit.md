# 現行ソースの通常テストと構文確認

- Worker: coordinator
- Outcome: partial regular test coverage and syntax audit completed; formal acceptance pending
- Execution Repository: control-plane、runner、protocol、web
- Updated At: 2026-11-17T15:12:22Z

## 検証

- 現行Control Planeの通常テスト収集から、Git履歴を作成する3ファイルだけを除き、残る362ファイルを隔離環境で実行した。3,217件中2,897件成功、fail／cancel／todoは0、320件はskip。通常CIが除外するDBゲートは含まない。
- 実行前後にControl PlaneとProtocolの対象入力が隔離コピーと一致した。結合SHA-256はControl Plane `938064a4c889fa904c46fbecebcbca4b23480b388a50fce5f97d31db9b2195b2`、Protocol `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce`。外部通信とGit実行を制限した。
- 4 Repositoryの管理対象・未追跡TypeScript／TSXを構文解析した。独自class宣言・class式と、製品コード中の直接的な `Object.assign(new Error(...))` は0件。テスト用のエラー模擬は対象を分けた。
- 再exportのみのファイルとして検出したのは、別URLを公開するControl PlaneのNext.js Route 1件と、Protocolの公開package入口2件だった。Runnerの既存テストは両方のConversation URLを扱い、Protocolのpackage設定は両入口を公開している。
- 5 Repositoryの `git diff --check` が成功した。

## 留保

- Git操作を必要とする3ファイルと320件のskipを成功に含めない。合成Demo fixture、Mapの実Git E2E、正式受入もこの結果では完了していない。
