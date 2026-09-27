# AWOP-09-21-C12: Project設定からAI許可UIを除き利用CLI表示を整える

- 状態：BACKLOG
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md`（02-project-access、09-interface-and-artifacts、12-acceptance-scenarios AC-27、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C4、AWOP-09-21-C10、AWOP-09-21-C11
- 所有Repository：`awop-web`

## 目的

Project設定からAI許可UIを除き利用CLI表示を整える。

## Write Scope

- `src/app/project-settings/`
- `src/app/current-user/`
- `tests/`

## 対象

- [ ] Project設定のProvider／Adapter許可入力を除く。C4で整理した固定Permission Matrix／現在ユーザー権限一覧を再導入しない
- [ ] 利用者自身のRunnerで使用可能なCodex CLI／Claude Codeと未設定時の解除操作を適切な個人領域に表示する

## 対象外

- Provider Account秘密値の表示、CLI本体の設定変更

## 受け入れ条件

- [ ] Project AdminでもProject単位のAI許可を編集できない
- [ ] Admin／Member／Viewerに不要な権限一覧を表示しない
- [ ] CLI未設定と接続可能状態をAPIの事実に従って示す

## 検証

- [ ] Role別・CLI状態別の画面Test

## 実装メモ

所有Repositoryは`awop-web`。正式Ticketの受入済み仕様を正本とし、該当Repositoryの既存PRとmainの競合状態、Group Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。
