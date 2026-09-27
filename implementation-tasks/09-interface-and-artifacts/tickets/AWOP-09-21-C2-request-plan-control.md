# AWOP-09-21-C2: Request会話と初期Task計画をControl Planeへ接続する

- 状態：BACKLOG
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/03-request-contract.md`（03-request-contract、04-workflow、12-acceptance-scenarios AC-01／AC-02／AC-27、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C0、AWOP-09-21-C1、AWOP-09-20-C1
- 所有Repository：`awop-control-plane`

## 目的

Request会話と初期Task計画をControl Planeへ接続する。

## Write Scope

- `src/control-server/request/`
- `src/control-server/request/supervisor/`
- `src/app/api/projects/[projectId]/requests/`
- `src/control-server/persistence/task-plan-repository-contract.ts`
- `tests/`

## 対象

- [ ] Web ChatとRunner CLIの会話をRequester本人のRunner上のSupervisorへ配送し、質問・回答・承認を開始した入口へ返す
- [ ] 承認済みTask Contractから初期Task Plan／Task Group／Taskを冪等に作成する
- [ ] 計画Roleの参加者による範囲内の見直しを受け、Goal・AC・許可範囲の変更はRequester再承認へ送る

## 対象外

- Web／CLI表示実装、Task Contract範囲外の暗黙変更

## 受け入れ条件

- [ ] Web開始／CLI開始の両入口を同じControl Planeの認可・永続化へ接続し、固定契約またはMock Runnerで承認と初期Task作成を確認できる。実接続は親Ticketで確認する
- [ ] Runnerオフライン時は理由付き待機となり、別利用者のRunnerへ承認前Requestを渡さない
- [ ] 無権限、Project越境、古いContract Version、重複結果を拒否する

## 検証

- [ ] 会話・承認・初期TaskのIntegration／DB Gate
- [ ] オフライン・再送・Version競争の否定系

## 実装メモ

所有Repositoryは`awop-control-plane`。正式Ticketの受入済み仕様を正本とし、AWOP-09-20の当該PR競合解消とGroup Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。
