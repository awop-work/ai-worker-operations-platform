# AWOP-09-21-C1: 固定Project権限と二つの作成Roleを認可へ反映する

- 状態：BACKLOG
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/02-project-access.md`（02-project-access、12-acceptance-scenarios AC-01／AC-06、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-19（DONE）
- 所有Repository：`awop-control-plane`

## 目的

固定Project権限と二つの作成Roleを認可へ反映する。

## Write Scope

- `src/control-server/authorization/`
- `src/app/api/projects/[projectId]/roles/`
- `src/control-server/persistence/role-permission-repository.ts`
- `prisma/`
- `tests/`

## 対象

- [ ] Admin／Member／Viewerの操作権限を固定し、ProjectごとのPermission編集経路を廃止する
- [ ] 要件・仕様チケット作成Roleと作業チケット計画Roleの付与・解除と永続化をAdmin／Memberに限る
- [ ] Web／Runner両入口のRequest作成・計画見直しでMembership、管理Role、追加Role、対象Contractを検査する

## 対象外

- Web画面の編集、Request会話そのもの

## 受け入れ条件

- [ ] Viewerへの追加Role付与とRoleのないAdmin／Memberの作成操作を拒否する
- [ ] 同じAdmin／Memberへの両Role付与、解除後の即時拒否、Project越境拒否を確認できる
- [ ] 固定権限の監査記録を保持し、Permission編集APIは利用できない

## 検証

- [ ] 認可Unit／IntegrationとDB Gate
- [ ] 古いRole割当・解除・Project越境の否定系

## 実装メモ

所有Repositoryは`awop-control-plane`。正式Ticketの受入済み仕様を正本とし、該当Repositoryの既存PRとmainの競合状態、Group Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。
