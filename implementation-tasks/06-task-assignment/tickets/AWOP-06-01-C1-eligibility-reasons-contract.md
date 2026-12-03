# AWOP-06-01-C1: 受領不可理由とEligibility契約試験

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) 節9.1、9.3
- 対応AC：AC-03、AC-06、AC-07
- 親チケット：AWOP-06-01
- 依存：AWOP-06-01-C0

## Write Scope

- `src/control-server/task-assignment/eligibility-reasons-contract.ts`（新規。C0の判定入力／結果を利用した不足条件・次の操作者・解除条件の契約と副作用なし理由判定だけを定義する）
- `tests/unit/awop-06-01-eligibility-reasons-contract.test.ts`（新規。理由契約とstale／不足条件の表駆動Unit Test）
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-01-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存のC0 Source／Test、Project／Role／Permission、Conflict、Map、Runner、Repository、Claim／Lease／Reservation／Execution、Queue、API、UI、Schema／Migration、`package.json`、既存tsconfig、他Ticket、Ticket statusは変更しない。Project／Task／Runnerの実Repository接続やDB Migrationは実装せず、既存契約とC0の純粋Predicateを入力として利用する。

## 目的

Eligibility不成立を理由・解除者・解除手順付きで返し、IP-07A／IP-08A契約との結合を検証する。

## 対象

- [x] 不足条件ごとの理由、次の操作者、解除条件を構造化する
- [x] 判定入力Versionを結果へ記録する
- [x] Assignee未設定、Role／Permission失効、枠不足、Binding不一致、stale Versionを試験する

## 受け入れ条件

- [x] 不足条件ごとに理由、解除者、解除手順を返す
- [x] IP-07AとIP-08Aの型を再定義せず利用する
- [x] 同じ入力Versionの理由判定が決定的である

## 検証

- [ ] Project、Task、Runner Integration Test
- [x] 否定系契約Test

Project／Task／Runner Integration TestはGroup統合Gateへdeferする。
