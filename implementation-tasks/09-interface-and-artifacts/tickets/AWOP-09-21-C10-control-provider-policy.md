# AWOP-09-21-C10: Project単位のProvider／Adapter許可を認可経路から除く

- 状態：BACKLOG
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/05-local-runner.md`（05-local-runner、09-interface-and-artifacts、12-acceptance-scenarios AC-27、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C1、AWOP-09-20-C1
- 所有Repository：`awop-control-plane`

## 目的

Project単位のProvider／Adapter許可を認可経路から除く。

## Write Scope

- `src/control-server/provider-permission.ts`
- `src/control-server/persistence/provider-permission/`
- `src/app/api/projects/`
- `prisma/`
- `tests/`

## 対象

- [ ] Project AdminとRunner OwnerのProject単位Provider／Adapter個別許可をAI CLI起動条件から外す
- [ ] 実行に使ったCLI・Adapter・Providerの監査を維持し、Task権限とRunner／Repository Bindingを検査する
- [ ] 旧許可設定API／保存値の扱いを移行条件に従って整理する

## 対象外

- RunnerのCLI Adapter実装、Repository由来Command通信許可の緩和

## 受け入れ条件

- [ ] Project単位の旧許可がなくても認証済みCLIは正規のTaskで利用できる
- [ ] 未認証CLI、Binding不一致、権限外Taskは拒否される
- [ ] 既存永続Dataで起動判断を誤らず、秘密値をControl Planeへ保存しない

## 検証

- [ ] 認可・移行・監査のUnit／Integration／DB Gate

## 実装メモ

所有Repositoryは`awop-control-plane`。正式Ticketの受入済み仕様を正本とし、AWOP-09-20の当該PR競合解消とGroup Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。
