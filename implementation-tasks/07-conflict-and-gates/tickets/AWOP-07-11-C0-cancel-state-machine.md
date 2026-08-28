# AWOP-07-11-C0: Cancel状態機械とExecution無効化

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節12.5
- 対応AC：AC-08、AC-18
- 親チケット：AWOP-07-11
- 依存：AWOP-07-08、AWOP-05-09、AWOP-06-06

## 目的

Task状態別のCancel開始条件とCANCELING遷移を定義し、旧Executionからの更新・再開・Finalizerを無効化する。

## 対象

- [ ] Cancel権限と状態別開始条件を実装する
- [ ] CANCELING遷移とExecution無効化を行う
- [ ] 旧ExecutionのResult、Artifact、再開、Finalizerを拒否する
- [ ] ClaimとLeaseを解放する条件を定義する

## 受け入れ条件

- [ ] Cancel受付後に旧Executionの全更新とGit操作を拒否する
- [ ] DONE TaskのCancelを拒否してRevert Requestを案内する
- [ ] Cancel時に新差分・Test・Checkpointを作らない

## 検証

- [ ] 状態別遷移・権限Unit Test
