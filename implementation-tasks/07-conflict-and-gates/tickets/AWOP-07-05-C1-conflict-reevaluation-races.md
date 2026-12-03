# AWOP-07-05-C1: Conflict再判定と競争試験

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.2、10.4、10.7、12.3
- 対応AC：AC-04、AC-15
- 親チケット：AWOP-07-05
- 依存：AWOP-07-05-C0

## Write Scope

- `src/control-server/conflict/conflict-decision-application.ts`（受領／WAITING再開時の最新Conflict Snapshot・Reservation再読込ゲートの最小変更だけ）
- `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts`（受領直前のEligibility／Reservation競争境界の最小変更だけ）
- `src/control-server/workflow/execution-management.ts`（WAITING再開時に旧Decisionを適用しない判定接続の最小変更だけ）
- `tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts`
- `tests/integration/awop-07-05-c1-conflict-reevaluation-races.test.ts`
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-05-C1/`（Host回収が生成するSummaryだけ）

`queue-repository.ts`、`queue-admission.ts`、`queue-scheduler.ts`（PR #17領域）、`queue-ordering.ts`／`queue-contract.ts`（C0領域）、Conflict persistence／Schema／Migration、Task state machine、Request／Reapproval（AWOP-03-08）、Map／Runner／UI、package／tsconfig、他Ticket・README・EXECUTION_ORDER・status・mainは変更しない。既存の再判定Portだけで満たせない場合は実装を広げずCoordinatorへ返す。

## 目的

受領、範囲追加、Map更新、Human Gate解決、WAITING再開時にConflictを最新入力で再判定する。

## 対象

- [x] 各再判定Triggerを実装する
- [x] 入力Version変更時に古いDecisionを適用しない
- [x] 承認直後のReservation取得やMap更新との競争を試験する

## 受け入れ条件

- [x] Human Gate解決後もReservation、FIFO、依存を再確認する
- [x] stale Decisionを再開へ適用しない
- [x] 競争時に同時実行可否を誤って緩和しない

## 検証

- [x] DB Integration／Race Test

## Coordinator受入Evidence

- Attempt 4のReportを収集し、変更はWrite Scope内の受領直前再確認、WAITING再開入口、専用Unit／Integration Testの4 Pathに限定され、追加変更なしでcompletedとなったことを確認した。
- `npm run build:control-plane-tests`、対象Unit（1件）、既存Conflict Decision Application Unit（10件）、`npm run typecheck`、`npm run lint`、`git diff --check` が成功した。Lintの既存警告1件は変更外である。
- Coordinatorが専用loopback `awop_test`で `awop-07-05-c1-conflict-reevaluation-races.test.ts` を実行し、stale Map Snapshot拒否とMap更新競争の2件を非Skipで成功させた。旧Decisionの適用拒否とTransaction直列化を確認した。
- 専用DBの接続値・Credentialは記録していない。Repository全体回帰はRuntime RepositoryのPR CIへ委譲する。
