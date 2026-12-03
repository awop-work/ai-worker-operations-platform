# AWOP-06-02-C0: Claim・Lease・Reservation原子Transaction

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) 節9.1
- 対応AC：AC-03、20.1共通安全確認
- 親チケット：AWOP-06-02
- 依存：AWOP-06-01、IP-01のDB排他境界

## Write Scope

- `src/control-server/task-assignment/claim-reservation/`（C0の受領Transaction実装と入力・永続化境界。既存のEligibility／Conflict／Runner契約を利用する）
- `prisma/models/task-workflow.prisma`（Claim／Lease／Execution／Change ReservationのC0に必要なSchema制約）
- `prisma/migrations/00000000000020_awop_06_02_claim_reservation_transaction/`（C0のSchema／DB制約Migration）
- `tests/unit/awop-06-02-claim-reservation-transaction.test.ts`
- `tests/integration/awop-06-02-claim-reservation-transaction.test.ts`
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-02-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存のAWOP-06-01 Source／Test、Runner Binding、Conflict Snapshot、AWOP-06-02-C1／C2、API、UI、共有設定、`package.json`、既存tsconfig、Ticket状態、`EXECUTION_ORDER.md`、領域READMEは変更しない。C0はRunner Command outbox接続、Task Group全件予約、FIFO運用、WAITING／Resumeを先取りしない。

## 目的

Transaction内でEligibilityを再判定し、Claim、Lease、Reservation、Execution、Task状態を全件成功または全件rollbackで確定する。

## 対象

- [x] Transaction内Eligibility再判定
- [x] 一Task一有効ClaimのDB制約
- [x] LeaseとRunner ID Binding
- [x] 重なるChange Reservation排他
- [x] 新ExecutionとIN_PROGRESS遷移

## 受け入れ条件

- [x] 全Recordが揃うか、どれも作られない
- [x] 複数有効Claimと重複ReservationをDB制約で防ぐ
- [x] Transaction中のVersion変更で受領を拒否する

## 検証

- [x] DB制約、rollback Integration Test
