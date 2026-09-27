# AWOP-09-21-C6: 仕様競合の根拠と判断先をHuman Gate画面へ表示する

- 状態：BACKLOG
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/07-conflict-and-gates.md`（07-conflict-and-gates、09-interface-and-artifacts、12-acceptance-scenarios AC-04、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C5
- 所有Repository：`awop-web`

## 目的

仕様競合の根拠と判断先をHuman Gate画面へ表示する。

## Write Scope

- `src/app/human-gates/`
- `src/app/projects/[projectId]/tasks/`
- `tests/`

## 対象

- [ ] 競合する仕様、Supervisorの推奨案、根拠、影響、Task／Mapへのリンクを判断画面に示す
- [ ] 元Requesterの判断とAdminへのエスカレーションを既存の承認操作へ接続する

## 対象外

- 新しいHuman Gate判断種別の追加

## 受け入れ条件

- [ ] 仕様変更とHuman Gate対象の真の競合を取り違えない
- [ ] 自分に割り当てられた判断と自分が判断待ちの対象だけを適切に示す
- [ ] 権限外のGate判断をAPI拒否として扱う

## 検証

- [ ] 画面Interactionと権限別表示Test
- [ ] 複数Task・Requesterの確認

## 実装メモ

所有Repositoryは`awop-web`。正式Ticketの受入済み仕様を正本とし、該当Repositoryの既存PRとmainの競合状態、Group Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。
