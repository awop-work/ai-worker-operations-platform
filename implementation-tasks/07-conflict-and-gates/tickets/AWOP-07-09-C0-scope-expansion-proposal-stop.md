# AWOP-07-09-C0: 範囲追加Proposalと依存部分停止

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節11.1、11.3
- 対応AC：AC-11、AC-22
- 親チケット：AWOP-07-09
- 依存：AWOP-07-07、AWOP-05-09、IP-04のImplementation Worker

## Write Scope

- `src/control-server/workflow/scope-expansion-proposal.ts`（新規。同一責務内の追加範囲Proposalを検証し、既承認範囲の継続と追加範囲に依存する部分の停止、Task Assigneeを最初の承認者候補とするHuman Gate／Requester再承認への分類を返す副作用のない境界）
- `tests/unit/awop-07-09-c0-scope-expansion-proposal.test.ts`（Proposal分類、承認者、停止範囲、Contract外再承認を確認する最小Unit Testだけ）
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-09-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の`blocker-contract.ts`／`blocker-recovery.ts`、Task／Execution／Queue／Claim／Lease／Change Reservationの永続化・mutation、Human Gate永続化・認可、Conflict／Map／Task Impact、Schema／Migration、API／UI、既存Test、`package.json`、共有tsconfig、Ticket status、README、EXECUTION_ORDER、mainは変更しない。C0はProposalの分類と停止計画を返すDomain境界だけに限定し、実際のGate記録、Reservation取得、Task／Execution更新、承認後のMap／Conflict再判定と新Execution再開はC1へ渡す。AI Worker／Supervisorによる承認、Contract外変更の自動実行、未承認範囲への書込みを追加しない。

## 目的

同一責務内の書込範囲追加をWorker Proposalとして受け、新範囲へ書く前に依存部分だけを停止する。

## 対象

- [ ] Workerの追加範囲Proposalを定義する
- [x] Workerの追加範囲Proposalを定義する
- [x] 新対象への書込み前に停止する
- [x] 判断に依存しない既承認範囲を継続可能にする
- [x] Contract内追加とGoal／AC／除外範囲変更を区別する
- [x] Task Assigneeを最初の承認者候補にする

## 受け入れ条件

- [x] 追加範囲へ承認前に書き込まない
- [x] AI Worker／Supervisorが承認者にならない
- [x] Contract外変更をRequester再承認へ送る

## 検証

- [x] 範囲追加分類Unit Test

## Coordinator開始ゲート（2026-09-15）

- AWOP-07-07とAWOP-05-09は`DONE`で、Human Gate、Task Assignee、Checkpoint／同一Runner再開の既存Contractを利用できる。IP-04のImplementation Workerは範囲変更Proposalの入力元として扱い、Worker内部の実装はC0へ持ち込まない。
- 要件11.1／11.3に従い、既承認範囲のうち判断に依存しない部分は継続し、追加範囲に依存する部分だけを停止する。Task Assigneeを最初の承認者候補とし、AI Worker／Supervisorは承認者にしない。
- C0は副作用のないProposal／停止分類までを受入対象とし、承認後の再判定・追加Reservation・新ExecutionはC1で扱う。AWOP-07-08のBlocker Contractは変更しない。

## Coordinator acceptance (2026-09-15)

- completed Reportを確認し、`_collect AWOP-07-09-C0`を実行した。実装差分は`src/control-server/workflow/scope-expansion-proposal.ts`と対象Unit Testの2ファイルに限定され、既存のBlocker Contract／Recovery、Task／Execution／Queue／Reservation／Gate永続化、Schema／Migration、API／UIは変更していない。
- Coordinator検証：対象Unit Test 5/5 pass、対象ESLint pass、`git diff --check` pass。Contract内追加はTask Assignee Human Gateへ、Contract外／Goal・AC・除外範囲変更はRequester再承認へ分類され、承認前の`requestedScope`書込みを禁止することを確認した。
- Control Plane全体typecheckの既存Scope外エラーは残るが、本Ticket対象ファイルのエラーではない。追加の全体回帰Testは実行・追加していない。
