# AWOP-09-21-C9: Integration Confirmationの手動PR／Commit入力を表示する

- 状態：BACKLOG
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/09-interface-and-artifacts.md`（09-interface-and-artifacts、12-acceptance-scenarios AC-17、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C8
- 所有Repository：`awop-web`

## 目的

Integration Confirmationの手動PR／Commit入力を表示する。

## Write Scope

- `src/app/projects/[projectId]/tasks/`
- `tests/`

## 対象

- [ ] Integration Confirmation時だけRepository、PR番号またはCommit SHAを手動入力できる
- [ ] 照合中・不一致・再取得・追加Evidence・取消しの結果をTask Assigneeへ表示する

## 対象外

- GitHub Repository Picker、PR自動検索

## 受け入れ条件

- [ ] 候補を自動生成せず、入力の取消し・再入力ができる
- [ ] 指定だけでは完了表示にせず、照合失敗理由を示す
- [ ] 権限外には操作を出さない

## 検証

- [ ] 入力・取消し・失敗・成功のInteraction Test

## 実装メモ

所有Repositoryは`awop-web`。正式Ticketの受入済み仕様を正本とし、該当Repositoryの既存PRとmainの競合状態、Group Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。
