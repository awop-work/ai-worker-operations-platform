# AWOP-06-01-C0: Eligibility入力と純粋Predicate

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) 節9.1、9.3
- 対応AC：AC-03、AC-06、AC-07
- 親チケット：AWOP-06-01
- 依存：AWOP-07-03、AWOP-08-03、IP-02のProject／Role／Permission、IP-05のRunner状態

## Write Scope

- `src/control-server/task-assignment/eligibility-input-predicate.ts`（新規。Eligibility入力型と副作用なしPredicateだけを定義する）
- `tests/unit/awop-06-01-eligibility-input-predicate.test.ts`（新規。Predicateの表駆動Unit Test）
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-01-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存のProject／Role／Permission、Conflict、Map、Runner、Repository、Claim／Lease／Reservation／Execution、Queue、API、UI、Schema／Migration、`package.json`、既存tsconfig、他Ticket、Ticket statusは変更しない。既存のIP-02、IP-05、IP-07A、IP-08A契約を入力として利用し、Conflict判定、Map解析、Runner状態取得、永続化、受領Transactionは実装しない。

## 目的

UserとRunnerの受領可否をVersion固定入力から副作用なしで判定するPredicateを実装する。

## 対象

- [x] Membership、Role／Permission、Taskの明示Assigneeを入力へ固定する
- [x] Task／Task Group依存、Conflict Decision、File Map、FIFOを入力へ固定する
- [x] Runner Owner、AVAILABLE、Repository Binding、Adapter、実行制限、空き枠を入力へ固定する
- [x] Userと実行Runnerを一つの判定で選ぶ

## 受け入れ条件

- [x] Client指定IDだけを根拠にしない
- [x] stale Conflict、Map、Runner Sessionを受領可にしない
- [x] 同じ入力Versionへ同じ判定を返す

## 検証

- [x] predicate表駆動Unit Test
