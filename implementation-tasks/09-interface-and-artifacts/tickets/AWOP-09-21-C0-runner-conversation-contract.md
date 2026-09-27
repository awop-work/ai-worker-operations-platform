# AWOP-09-21-C0: Web／CLIのRequest・計画相談を共通Runner契約へ載せる

- 状態：BACKLOG
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/03-request-contract.md`（03-request-contract、04-workflow、07-conflict-and-gates、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-19（DONE）
- 所有Repository：`awop-protocol`

## 目的

Web／CLIのRequest・計画相談を共通Runner契約へ載せる。

## Write Scope

- `runner-api/runner-protocol-contract.ts`
- `runner-api/index.ts`
- `tests/runner-protocol-contract.test.ts`

## 対象

- [ ] Request会話、Task Contract承認、初期Task Plan／Task結果、計画見直し、仕様変更意図の質問・回答を同じ認証済みRunner配送形式で表す
- [ ] Web開始／CLI開始の入口、Requester／計画RoleのActor、Project・Request・Contract Version、冪等キーを型で区別する

## 対象外

- BrowserからRunnerへの直接接続、CLI固有の起動実装

## 受け入れ条件

- [ ] Actor、Project、Version、冪等キーの識別子を欠落なく表現し、不正形式をParserが拒否する。認可・重複・古い結果の判定はC1／C2が行える
- [ ] Codex CLIとClaude Codeで同じControl Plane向け結果契約を使える

## 検証

- [ ] 契約Parserの正常・欠落・Version違い・重複Test
- [ ] TypecheckとBuild

## 実装メモ

所有Repositoryは`awop-protocol`。正式Ticketの受入済み仕様を正本とし、該当Repositoryの既存PRとmainの競合状態、Group Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。
