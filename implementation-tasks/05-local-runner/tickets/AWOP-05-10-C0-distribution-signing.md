# AWOP-05-10-C0: macOS Runner配布と署名

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.1から8.7、[13 決定事項](../../../requirements/13-decisions.md) B-06
- 対応AC：AC-08、AC-17、20.1共通安全確認
- 親チケット：AWOP-05-10
- 依存：AWOP-05-03、AWOP-05-04、AWOP-05-09、B-06

## 目的

B-06 Revision 1で承認された方式に従い、Apple Silicon／macOS 26.x向けVersion付きZIP、固定VersionのNode.js 24 runtime、署名・notarization確認、install／uninstall、状態Schema更新手順を固定する。実署名・notarization・Uploadは個別承認前に行わない。

## 対象

- [ ] Runner設定・CLI利用手順ページを正式入口として、現行Version、対応環境、checksum、署名・notarization確認、Version付きZIPのDownload Linkを反映する
- [ ] Developer ID Application署名、各VersionのApple notarization成功確認、固定VersionのNode.js 24 runtime同梱を配布契約へ反映する
- [ ] install、uninstall、手動更新・再配布手順をUser scope、Version付きDirectory、current Version切替、LaunchAgent、Terminal Pairingの順で作る
- [ ] LaunchAgentとlocal state schemaの更新手順を実装する
- [ ] 失敗時の診断情報とLog伏字を定義する

## 対象外

- Runner自動Update
- Windows／Linux配布
- 実macOSでの受入Evidence取得

## 受け入れ条件

- [ ] 新規macOS利用者が配布物からRunner登録とLaunchAgent起動へ進める
- [ ] uninstall後にprocessとLaunchAgentが残らない
- [ ] Node.js事前導入、管理者権限、System-wide install、自動Updateを要求しない
- [ ] 未署名、notarization未成功、checksum不一致、未対応OS／CPU、migration失敗を成功扱いにせず、旧Version・旧stateを保持して安全停止する
- [ ] uninstallでRepository、通常Worktree、Git／AI CLI Credential、他Runnerの状態を削除しない
- [ ] 外部署名サービスへの送信は明示承認なしに実行しない

## 検証

- [ ] 配布設定とschema migration Unit Test
- [ ] clean install、update、uninstall Integration Test
