# AWOP-10-02-C1: Migration Upgradeと途中失敗試験

- 状態：READY
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.2、[11](../../../requirements/11-release-plan.md) 19.5
- 対応AC：Release Readiness
- 親チケット：AWOP-10-02
- 依存：AWOP-10-02-C0

## 目的

一つ前のReleaseからのMigration Upgradeと途中失敗を再現し、安全に公開停止できることを確認する。

## 対象

- [ ] Upgrade Migration Testを実施する
- [ ] Migration途中失敗を再現する
- [ ] Health Check失敗と設定不足を検証する

## 受け入れ条件

- [ ] Migration失敗時に公開を継続しない
- [ ] 適用済みMigrationをReleaseへ追跡できる
- [ ] 途中失敗を成功扱いしない

## 検証

- [ ] Upgrade／Failure Test

## Coordinator割当（2026-09-29）

依存AWOP-10-02-C0は、mainのStaging Run `36484266367`で旧Control Plane Releaseから新Releaseへの9件の前進Migration、公開Health、成功記録を確認してDONE。C1はこの固定済みDeploy契約の失敗経路とApplication互換期間を検証する。既存の`deployment/staging/`と`scripts/deployment/`のFixtureを起点に、直前ReleaseからのUpgrade、Migration失敗、設定不足、起動またはHealth失敗、途中失敗の記録と公開切替の安全停止を、それぞれ根拠のある否定Caseで確認する。Migration適用後の失敗でDBだけが前進した場合も成功・自動Rollbackと記録せず、Release記録から旧Applicationとの互換性判断に必要な情報を追えるようにする。実Stagingの成功を失敗注入の証拠として読み替えない。

実行Repositoryは`spec`。Write Scopeは`deployment/staging/`、`scripts/deployment/`、必要な`tsconfig.deployment-tests.json`と`package.json`に限る。既存の汚れた作業TreeとPR #209、mainの#210／#211契約を確認し、他Ticketの差分を上書きしない。必要な追加Pathは変更前にReportへ返す。WorkerはGitHub、Staging VPS、Credential、製品DBへ接続しない。使い捨てローカルDBの非Skip検証が必要な場合は、安全な入口と対象を整えてCoordinatorへ返す。局所Test、`check:deployment`、Shell構文、`git diff --check`を行い、検証できた範囲と未確認の範囲を区別する。
