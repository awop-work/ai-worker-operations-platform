# AWOP-07-03-C1-R1: 受領Phase別Atomic Conflict適用

- 状態：BACKLOG
- 優先度：P0
- 見積もり：4人日
- 対応要件：[06 Task受領](../../../requirements/06-task-assignment.md) 節9.1、[07 Conflict Review](../../../requirements/07-conflict-and-gates.md) 節10.5、10.7
- 対応AC：AC-04、AC-05、AC-15、20.1共通安全確認
- 親チケット：AWOP-07-03-C1
- 依存：AWOP-07-03-C1
- 発生元：PR #82 Review High 1、Medium 2

## Write Scope

- `src/control-server/conflict/conflict-decision-application.ts`
- `tests/unit/awop-07-03-conflict-decision-application.test.ts`
- `tests/integration/awop-07-03-conflict-decision-apply.test.ts`
- `implementation-tasks/summaries/AWOP-07-03-C1-R1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

C0 Decision／Repository、Conflict Snapshot reader、Queue／Claim／Lease／Reservation mutation、領域06、API、Schema／Migration、Package、Ticket statusは変更しない。後続mutationは実装せず、同一Serializable Transaction内で利用するGate契約に閉じる。

## 目的

Queue登録／初回受領とWAITING再開を区別し、初回は自Task Reservationの先行取得を要求せず、再開は既存HELD Reservationを確認する。実適用可能な公開APIはtransaction-bound gateへ限定する。

## 対象

- [ ] `INITIAL_QUEUE_OR_RECEIPT`と`WAITING_RESUME`の適用Phaseを明示する
- [ ] 初回Phaseは最新Conflict Snapshotと既存Reservation群を再確認し、自Task ReservationなしでもNO_CONFLICTを許可する
- [ ] 再開Phaseは当該Task／Executionが維持するReservationのrevisionと`HELD`を必須にする
- [ ] 実適用APIをcaller mutationと同一Serializable Transactionで使う境界へ限定する
- [ ] pure evaluatorとTransactionをcommitして結果だけ返すAPIを実適用名で公開しない

## 受け入れ条件

- [ ] ReservationなしREADY TaskのNO_CONFLICTが受領predicateを通過し、同一Transaction内のReservation取得へ渡せる
- [ ] 他Taskの既存HELD Reservationとの競合、Snapshot stale、Queue／Claim更新は従来どおり拒否する
- [ ] WAITING再開で自Task Reservationがmissing／released／revision不一致なら拒否する
- [ ] 後続IP-06が非Atomic evaluatorを受領mutationへ誤用できない公開契約になる

## 検証

- [ ] Phase別NO_CONFLICT Unit Test
- [ ] 初回受領／再開とReservation race DB Integration Test
- [ ] 対象Typecheck／ESLint
- [ ] `git diff --check`
