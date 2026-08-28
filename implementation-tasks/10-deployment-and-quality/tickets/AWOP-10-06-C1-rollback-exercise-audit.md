# AWOP-10-06-C1: Rollback演習・Health Check・Audit

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[11](../../../requirements/11-release-plan.md) 19.5
- 対応AC：Release Readiness
- 親チケット：AWOP-10-06
- 依存：AWOP-10-06-C0

## 目的

Application起動失敗／Migration途中失敗から直前Releaseへ戻し、Health Check、Schema整合、Auditを確認する。

## 対象

- [ ] 起動失敗／Migration失敗を再現する
- [ ] Rollback後Health Checkを行う
- [ ] ApplicationとSchema整合を確認する
- [ ] 原因と復旧結果をAuditへ残す

## 受け入れ条件

- [ ] 直前Releaseへ手順どおり戻せる
- [ ] 古いApplicationと新Schema不整合を残さない
- [ ] 復旧結果を追跡できる

## 検証

- [ ] Rollback回帰Test
