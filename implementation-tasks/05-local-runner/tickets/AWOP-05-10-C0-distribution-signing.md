# AWOP-05-10-C0: macOS Runner配布と署名

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.1から8.7、[13 決定事項](../../../requirements/13-decisions.md) B-06
- 対応AC：AC-08、AC-17、20.1共通安全確認
- 親チケット：AWOP-05-10
- 依存：AWOP-05-03、AWOP-05-04、AWOP-05-09、B-06

## 目的

B-06で承認された方式に従い、macOS Runnerの配布物、署名、install／uninstall、状態Schema更新手順を固定する。

## 対象

- [ ] 配布形式、Code Signing、必要なnotarizationを反映する
- [ ] install、uninstall、手動再配布手順を作る
- [ ] LaunchAgentとlocal state schemaの更新手順を実装する
- [ ] 失敗時の診断情報とLog伏字を定義する

## 対象外

- Runner自動Update
- Windows／Linux配布
- 実macOSでの受入Evidence取得

## 受け入れ条件

- [ ] 新規macOS利用者が配布物からRunner登録とLaunchAgent起動へ進める
- [ ] uninstall後にprocessとLaunchAgentが残らない
- [ ] 外部署名サービスへの送信は明示承認なしに実行しない

## 検証

- [ ] 配布設定とschema migration Unit Test
- [ ] clean install、update、uninstall Integration Test
