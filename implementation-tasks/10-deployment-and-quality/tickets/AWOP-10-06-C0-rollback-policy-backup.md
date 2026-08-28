# AWOP-10-06-C0: Rollback判断とMigration前Backup

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[11](../../../requirements/11-release-plan.md) 19.5
- 対応AC：Release Readiness
- 親チケット：AWOP-10-06
- 依存：AWOP-10-02

## 目的

Application RollbackとDB復旧の判断条件を分離し、非互換Migration前のBackupと停止手順を固定する。

## 対象

- [ ] Application／DB復旧判断を分ける
- [ ] 非互換Migration前Backupを要求する
- [ ] 停止手順を定義する

## 受け入れ条件

- [ ] 直前Release Candidateへ戻る前提を明示する
- [ ] 任意Version無停止Downgradeを保証しない
- [ ] Migration障害時にData Model差異を隠さない

## 検証

- [ ] Rollback判断Unit Test
