# AWOP-09-21-C13: Supervisorが仕様変更と独立した食い違いを判定する

- 状態：BACKLOG
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/07-conflict-and-gates.md`（07-conflict-and-gates、12-acceptance-scenarios AC-04、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C0、AWOP-09-21-C3、AWOP-09-20-C2
- 所有Repository：`awop-runner`

## 目的

Supervisorが仕様変更と独立した食い違いを判定する。

## Write Scope

- `src/`
- `tests/unit/`
- `tests/integration/`

## 対象

- [ ] 新Requestと既存Task Contract／Mapの差を、仕様変更・独立した食い違い・意図不明に分類する
- [ ] 意図不明は新Requesterへの質問へ戻し、根拠と提案をControl Planeへ構造化して渡す

## 対象外

- Human Gateの永続化・Web表示

## 受け入れ条件

- [ ] 単なる仕様改訂をHuman Gate候補としない
- [ ] 独立して有効な仕様の両立不能だけを競合候補とし、判断根拠を保存できる
- [ ] 根拠不足を推測で確定せず質問へ戻す

## 検証

- [ ] 変更・食い違い・不明の代表Fixture
- [ ] 古いContract／Map、矛盾した回答の否定系

## 実装メモ

所有Repositoryは`awop-runner`。正式Ticketの受入済み仕様を正本とし、AWOP-09-20の当該PR競合解消とGroup Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。
