# AWOP-07-10-C1: 親Task再計画と依存WAITING

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節11.2
- 対応AC：AC-06、AC-11、AC-22
- 親チケット：AWOP-07-10
- 依存：AWOP-07-10-C0

## Write Scope

- `src/control-server/workflow/parent-task-replan-waiting.ts`（新規。C0の`ChildTaskCreationCandidate`と親Task／依存Graphの入力を受け、子Task・依存登録の受渡し、独立範囲の継続、子Task依存部分のWAITING、Change Reservation維持を表すServer-ownedな判定を返す副作用なし境界。既存Task state lifecycleの契約を再利用し、Project越境、自己依存、循環依存を拒否する）
- `tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts`（C0 ProposalからC1判定への接続、子Task／依存作成の受渡し、独立範囲、Reservation維持、WAITING、循環依存拒否を確認するin-process Integration Testだけ）
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-10-C1/`（本Ticket用に新規作成するSummaryだけ）

実Task／Task Plan／Task Dependencyの永続化、Task Group受領、Queue／Claim／Lease／Change Reservation／Executionのmutation、既存`task-state-lifecycle.ts`／`task-state-transition.ts`／`task-state-repository.ts`、C0 Proposal、Schema／Migration、API、UI、無関係な既存Test、`package.json`、共有tsconfig、他Ticket、Ticket status、README、EXECUTION_ORDER、mainは変更しない。判定結果の既存Workflowへの適用、実Task作成・依存登録、親Taskの状態更新とLease解放は既存のServer-owned Transaction境界へ渡し、WorkerまたはSupervisorから直接実行できる経路を追加しない。

## 目的

子Task作成後、親Taskが継続可能な範囲を再計画し、子Task依存部分だけをReservation維持のWAITINGへ移す。

## 対象

- [x] 親Taskが継続できる範囲を再計画する
- [x] 子Task依存部分をWAITINGへ移す
- [x] Change Reservationを維持する
- [x] 循環依存を拒否する

## 受け入れ条件

- [x] 子Taskなしで進める範囲は継続できる
- [x] 子Task依存親はReservationを維持してWAITINGになる
- [x] 循環依存を作成しない

## 検証

- [x] Proposalから子Task／依存作成Integration Test
- [x] 循環依存否定Test

## Coordinator開始ゲート（2026-09-16）

- AWOP-07-10-C0は`DONE`として受入済みで、親の先行依存AWOP-07-06も`DONE`。IP-03のTask ContractとIP-04のSupervisor境界はC0から継続利用する。
- C1はC0の候補を受ける親再計画・WAITING判定の境界に限定する。AWOP-06-06が現在変更中のQueue／Claim／Lease／Execution／lifecycle実装とWrite Scopeを共有しないため、`none`／`control-plane`で並行Dispatch可能と判断した。
- Local Test DB、外部接続、Schema／Migrationは不要で、Integration Testはin-processの既存Contract接続として実行する。実Task永続化やTransaction mutationの追加が必要になった場合はScopeを広げず、Workerはpartial Reportで返す。

## Coordinator受入記録（2026-09-16）

- Worker-2 attempt-01のReportを確認し、`_collect AWOP-07-10-C1`を実行した。実装差分は`src/control-server/workflow/parent-task-replan-waiting.ts`と`tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts`の2ファイルに限定され、既存のTask／Task Plan／Dependency／Queue／Claim／Lease／Reservation／Execution mutation、C0、Schema／Migration、API／UIは変更されていない。
- Coordinator検証：C0/C1接続を含む対象Test 6/6、対象ファイルESLint、`git diff --check`が成功した。C0の実行可能な子Task候補から、親の独立範囲を`CONTINUE`、子Task依存範囲を`WAITING`、待機理由を`DEPENDENCY`／解除Actionを`RESOLVE_DEPENDENCY`、Change Reservationを`RETAIN`として既存Server-owned Transactionへ渡すことを確認した。親を子Taskへ依存させる循環は拒否される。
- `npm run typecheck:control-plane-tests`は既存の`src/control-server/conflict/conflict-review-trigger.ts:101`のTS2554だけで失敗する。C1の変更Path外であり、本Ticket固有の失敗とは扱わない。Local Test DBおよび全体回帰Testは不要な境界のため実行・追加していない。
- C1を受入し、親Ticketの全子Ticket成果と親Acceptance Criteriaの最終確認へ進める。
