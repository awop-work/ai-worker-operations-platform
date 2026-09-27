# AWOP-09-21-C5: 仕様変更と独立した競合を分けHuman Gate担当を決める

- 状態：BACKLOG
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/07-conflict-and-gates.md`（07-conflict-and-gates、12-acceptance-scenarios AC-04、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C1、AWOP-09-21-C13、AWOP-09-20-C1
- 所有Repository：`awop-control-plane`

## 目的

仕様変更と独立した競合を分けHuman Gate担当を決める。

## Write Scope

- `src/control-server/conflict/`
- `src/control-server/gate/`
- `src/control-server/request/`
- `tests/`

## 対象

- [ ] 新依頼が既存仕様の変更・置換か、別々に有効な仕様の食い違いかを保存済みContract／Evidenceと照合する
- [ ] 意図不明なら新RequestのRequesterへ質問し、変更なら再承認とTask見直しへ送る
- [ ] 真の仕様競合だけHuman Gateにし、元の要件・仕様チケットRequesterを初期承認者とする

## 対象外

- WebのGate表示、ファイル競合判定の全面改修

## 受け入れ条件

- [ ] 単なる仕様変更でHuman Gateを作らない
- [ ] 真の競合では食い違い、推奨案、根拠、影響と元Requesterを記録する
- [ ] Requesterが判断不能・他RequesterのTask変更・Project全体優先順位はAdminへエスカレーションする

## 検証

- [ ] 変更／競合／不明の分岐Integration
- [ ] Requester不在・越境・Version競争の否定系

## 実装メモ

所有Repositoryは`awop-control-plane`。正式Ticketの受入済み仕様を正本とし、AWOP-09-20の当該PR競合解消とGroup Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。
