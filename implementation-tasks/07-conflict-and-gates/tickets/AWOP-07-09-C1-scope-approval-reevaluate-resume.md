# AWOP-07-09-C1: 範囲追加承認後の再判定と再開

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節11.1、11.3
- 対応AC：AC-11、AC-22
- 親チケット：AWOP-07-09
- 依存：AWOP-07-09-C0

## 目的

範囲追加承認後にMap、Conflict、Reservationを再確認し、追加Reservation取得後だけ新Executionで停止部分を再開する。

## 対象

- [x] Project全体影響時のProject Adminエスカレーションを扱う
- [x] 承認後のMap／Conflict／Reservation再確認を行う
- [x] 追加Reservation取得後に新Executionを作る
- [x] 停止中Reservation競争、Contract更新、Runner Offlineを試験する

## 受け入れ条件

- [x] 追加Reservation取得前に再開しない
- [x] Contract更新後は古い承認を適用しない
- [x] Runner Offline時に別Runnerへ自動移行しない

## 検証

- [x] 停止・Gate・再判定・再開Integration Test

## Write Scope

- `src/control-server/workflow/scope-expansion-resume.ts`（C0 Proposalの承認結果を受け、Map／Conflict／Reservationの再確認、Project Adminエスカレーション、同じRunnerでの新Execution再開可否を束ねる境界。追加Reservation取得前は再開を許可しない）
- 既存のConflict／Execution／Reservation ContractまたはApplication境界（上記の責務を既存APIだけで構成できない場合に限る。既存のC0 `scope-expansion-proposal.ts`、Blocker Contract／Recoveryは変更しない）
- `tests/integration/awop-07-09-c1-scope-expansion-resume.test.ts`（停止・Gate・再判定・追加Reservation後の再開、競争・Contract更新・Runner Offlineの最小Integration Test）
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-09-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Schema／Migration、既存Map identity／lifecycle、Task／TaskImpact、API／UI、Runner実装、既存の無関係なTest、`package.json`、共有tsconfig、Ticket status、README、EXECUTION_ORDER、mainは変更しない。C1は承認済みProposalの再判定と安全な再開判断に限定し、承認者を追加したり、承認前の書込み・Reservation取得・Execution作成を行わない。全体回帰Testや、機能保証に不要な追加Testは作成しない。

## Coordinator開始ゲート（2026-09-15）

- AWOP-07-09-C0は`DONE`として受入済みで、AWOP-07-07とAWOP-05-09も`DONE`。C0のProposal／停止計画、既存Human Gate、Conflict再判定、Change Reservation、同じRunnerでのExecution再開Contractを再利用する。
- 要件11.1／11.3に従い、Contract更新後は古い承認を無効化し、Map／Conflict／Reservationを再確認して追加Reservation取得後だけ停止部分を新Executionで再開する。停止中のReservation競争は再開不可として扱う。
- 他TaskまたはProject全体へ影響する場合はProject Adminへエスカレーションし、Runner Offline時は別Runnerへ自動移行しない。AI Worker／SupervisorはHuman Gateを承認しない。
- 必須の対象Integration EvidenceはCoordinatorが受入時に確認する。C1は副作用のない再開計画境界で、DB Mutationは既存WorkflowのTransaction側へ委譲するため、新しいDB FixtureやDB接続を追加しない。Workerの環境実行エラーやDB接続不可は追加Testを増やす理由にせず、対象差分・対象Test・Coordinator検証を分けて記録する。

## Coordinator acceptance (2026-09-15)

- completed Reportを確認し、`_collect AWOP-07-09-C1`を実行した。実装差分は`src/control-server/workflow/scope-expansion-resume.ts`と`tests/integration/awop-07-09-c1-scope-expansion-resume.test.ts`の2ファイルに限定され、C0 Proposal、Blocker Contract／Recovery、Schema／Migration、Task／Execution／Reservationの既存Mutation、API／UIは変更していない。
- Coordinator検証：対象Integration Test 4/4 pass、対象ESLint pass、`git diff --check` pass、file-size check pass。承認、最新Contract／Map／Conflict／Reservation再確認、追加Reservation保持、同じRunnerオンライン時だけCheckpointから新Executionを計画し、Reservation競争・Contract更新・Runner Offline・Project Admin影響をWAITING／エスカレーションへ分岐することを確認した。
- Control Plane全体typecheckの既存Scope外TS2554は残るが、本Ticket対象ファイルのエラーではない。副作用のない境界のため、追加のDB Fixtureや全体回帰Testは実行・追加していない。
