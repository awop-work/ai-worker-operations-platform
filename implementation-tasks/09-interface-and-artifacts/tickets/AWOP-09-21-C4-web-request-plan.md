# AWOP-09-21-C4: Web Chatと追加Role操作を新しい依頼経路に合わせる

- 状態：BACKLOG
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/02-project-access.md`（02-project-access、03-request-contract、09-interface-and-artifacts、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C1、AWOP-09-21-C2、AWOP-09-21-C3
- 所有Repository：`awop-web`

## 目的

Web Chatと追加Role操作を新しい依頼経路に合わせる。

## Write Scope

- `src/app/projects/[projectId]/requests/`
- `src/app/request-contract-approval.tsx`
- `src/app/project-settings/`
- `tests/`

## 対象

- [ ] Request開始から質問・承認・初期Task確認までWeb Chat内で進める
- [ ] 計画Role保有者が承認済みContractのTask Planを相談・見直しできる表示を加える
- [ ] Adminが二つの追加RoleをAdmin／Memberへ付与でき、固定Permission Matrixの編集と現在ユーザー権限一覧を見せない

## 対象外

- CLI画面実装、任意のRole権限Editor

## 受け入れ条件

- [ ] Web開始のRequestが画面遷移を強制されずチケット化まで進む
- [ ] 権限のない参加者・Viewerへ作成／見直し操作を出さず、API拒否も正しく表示する
- [ ] 初期Task、再承認待ち、Runner待機の状態を利用者が区別できる

## 検証

- [ ] 画面Interaction／認可拒否Test
- [ ] Web↔Control Plane↔Runnerの代表操作

## 実装メモ

所有Repositoryは`awop-web`。正式Ticketの受入済み仕様を正本とし、該当Repositoryの既存PRとmainの競合状態、Group Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。
