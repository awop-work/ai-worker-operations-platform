# AWOP-09-21-C7: Runnerで手動指定PR／Commitと検証済み変更を照合する

- 状態：BACKLOG
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/04-workflow.md`（04-workflow、12-acceptance-scenarios AC-17、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-19（DONE）
- 所有Repository：`awop-runner`

## 目的

Runnerで手動指定PR／Commitと検証済み変更を照合する。

## Write Scope

- `src/`
- `tests/unit/`
- `tests/integration/`

## 対象

- [ ] Task Assigneeが指定したRepository＋PR番号またはCommit SHAを取得・検証する
- [ ] Remote基準Branch到達、検証済み変更との一致、Revertの有無を照合し、結果と不一致理由をEvidenceとして返す

## 対象外

- 別PR／Commitの自動発見、RemoteへのPush

## 受け入れ条件

- [ ] 番号／SHAだけでは統合済みにしない
- [ ] Squash／Cherry-pickの一致は検証し、不一致・別Repository・未到達・RevertではWAITINGを維持する
- [ ] 候補の自動探索を追加しない

## 検証

- [ ] 一時Git Repositoryで通常／Squash／Cherry-pick／Revert／不一致Test
- [ ] GitHubへの実書込みなしの局所検証

## 実装メモ

所有Repositoryは`awop-runner`。正式Ticketの受入済み仕様を正本とし、該当Repositoryの既存PRとmainの競合状態、Group Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。
