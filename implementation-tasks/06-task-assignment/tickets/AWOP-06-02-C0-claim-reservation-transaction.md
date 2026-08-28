# AWOP-06-02-C0: Claim・Lease・Reservation原子Transaction

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) 節9.1
- 対応AC：AC-03、20.1共通安全確認
- 親チケット：AWOP-06-02
- 依存：AWOP-06-01、IP-01のDB排他境界

## 目的

Transaction内でEligibilityを再判定し、Claim、Lease、Reservation、Execution、Task状態を全件成功または全件rollbackで確定する。

## 対象

- [ ] Transaction内Eligibility再判定
- [ ] 一Task一有効ClaimのDB制約
- [ ] LeaseとRunner ID Binding
- [ ] 重なるChange Reservation排他
- [ ] 新ExecutionとIN_PROGRESS遷移

## 受け入れ条件

- [ ] 全Recordが揃うか、どれも作られない
- [ ] 複数有効Claimと重複ReservationをDB制約で防ぐ
- [ ] Transaction中のVersion変更で受領を拒否する

## 検証

- [ ] DB制約、rollback Integration Test
