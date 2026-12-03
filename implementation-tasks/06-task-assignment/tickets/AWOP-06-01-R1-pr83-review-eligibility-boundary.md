# AWOP-06-01-R1: PR #83 Review修正（Viewer／Runner上限／解除主体）

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（レビュー追補。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up
- 対応要件：[02 Project、ユーザー、権限](../../../requirements/02-project-access.md) §4.3〜4.4、[05 Local Runner](../../../requirements/05-local-runner.md) §8.3、[06 Task受領](../../../requirements/06-task-assignment.md) §9.1〜9.3
- 対応AC：AWOP-06-01のAC-03、AC-06、AC-07
- 親チケット：AWOP-06-01
- 対象Ticket：AWOP-06-01-C0、AWOP-06-01-C1、AWOP-06-01-C0-F1
- 対象PR：#83
- 依存：AWOP-06-01-C0-F1

## Group実行Context

- Canonical Group：`AWOP-06-01`
- Integration target：`main`
- Base SHA：`4059a1387b6651b3dde48fe78cc78236e063b136`
- Group Branch：`awop-06-01-group`
- Group Worktree：Repository root worktree
- Branch owner：Coordinator
- Review開始時点のHead：`a1b16a0d074a96c7f95a7b48d1b47bf37d791265`
- PR：[#83](https://github.com/ka-akehi/ai-worker-operations-platform/pull/83)

## 目的

PR #83のレビューで確認された、既存Project Role契約とLocal Runner実行枠契約に対するEligibility境界および理由契約の不足を、最小変更で修正する。C0／C1／C0-F1の完了済み成果へ黙ってScopeを追加せず、既存のMembership／Permission、Runner枠、Reason Codeの責務を受領判定へ正しく反映する。

## レビュー指摘と仕様突合

- `requirements/02-project-access.md` §4.3〜4.4はViewerを閲覧専用とし、Request／Taskの作成、割当、受領、実行を禁止している。現在のPredicateはViewerの`TASK_RECEIVE: true` projectionを受領可としてしまうため、Viewerを常にfail-closedにする。
- `requirements/05-local-runner.md` §8.3はWorker上限をRunnerごとにRunner Ownerが管理し、初期リリースの重いExecutionを1件までとする。現在の空き枠判定はphysical slotだけを見ているため、`inUse < maxConcurrentExecutions`を満たさない入力と、Owner上限より大きいslot projectionを受領不可にする。
- Membership／Permissionの管理主体はProject Admin、Execution Limitの管理主体はRunner Ownerである。現在の`nextOperator`はMembership／Permission／Execution Limitを`PROJECT_ADMIN_OR_MEMBER`へ案内するため、Project AdminとRunner Ownerを独立した解除主体として表現する。

## Write Scope

- `src/control-server/task-assignment/eligibility-input-predicate.ts`（Viewer拒否とRunner Owner上限のfail-closed判定だけ）
- `src/control-server/task-assignment/eligibility-reasons-contract.ts`（既存Reason Codeに対する解除主体と同じ上限条件の反映だけ）
- `tests/unit/awop-06-01-eligibility-input-predicate.test.ts`（ViewerおよびRunner上限の回帰Test）
- `tests/unit/awop-06-01-eligibility-reasons-contract.test.ts`（Viewer／上限／解除主体のReason Contract Test）
- `tests/integration/awop-06-01-eligibility/eligibility.test.ts`（既存Integrationの期待する解除主体と回帰入力の最小追随）
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-01-R1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

Role／Permission catalog、Role Permission mutation、Runner設定の永続化、公開API、Schema／Migration、C0／C1／C0-F1の既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`package.json`、tsconfig、`main`は変更しない。新しいRoleやPermissionを追加せず、既存の`PERMISSION_DISABLED`と`RUNNER_OWNER`等のContractを利用する。Write Scope外の権限モデル変更が必要になった場合は実装を広げずCoordinatorへ返す。

## 対象

- [x] Membershipの`roleKey: VIEWER`と`TASK_RECEIVE: true`の組合せを、他の条件が全て成立していても受領不可にする
- [x] Viewerの受領不可を既存の`PERMISSION_DISABLED` Reasonへ固定し、解除主体を`PROJECT_ADMIN`として返す
- [x] Runnerの空き判定で`inUse < maxConcurrentExecutions`を必須にし、`capacity > maxConcurrentExecutions`および不正な枠値をfail-closedにする
- [x] `EXECUTION_LIMIT_DENIED`を`RUNNER_OWNER`、Membership／Permissionの管理系Reasonを`PROJECT_ADMIN`へ対応させ、Assignee設定などの`PROJECT_ADMIN_OR_MEMBER`は変更しない
- [x] 正常系Member／Project Adminと既存の他の否定系、決定性、非変更性を維持する

## 受け入れ条件

- [x] Viewer＋enabled `TASK_RECEIVE`＋その他全条件validのPredicateが`eligible: false`を返し、Viewer回帰Testがある
- [x] `maxConcurrentExecutions = 1`、`capacity = 2`、`inUse = 1`が受領不可になり、`inUse >= maxConcurrentExecutions`と`capacity > maxConcurrentExecutions`の回帰Testがある
- [x] Membership／Permissionの代表Reasonが`PROJECT_ADMIN`、Execution Limitの代表Reasonが`RUNNER_OWNER`となることをContract／Integration Testで確認する
- [x] Role／Permission catalog、公開API／Schema、Runner設定の永続化、C0／C1の既存Acceptance Criteriaを変更していない
- [x] 変更がWrite Scope内で、`git diff --check`が成功する

## 検証

- [x] `npm run typecheck:spikes`
- [x] C0／C1対象Unit Test
- [x] `tests/integration/awop-06-01-eligibility/eligibility.test.ts`の対象Integration Test
- [x] 変更対象Test／SourceのESLint
- [x] `git diff --check`

## Coordinator Review

2026-09-06にWorker Report、実差分、既存要件・Ticket、Acceptance Criteria、局所ValidationをCoordinatorが突合した。変更はViewer拒否、Runner Owner上限、Eligibility Reason Contractと回帰TestおよびSummaryに限定され、Role／Permission catalog、公開API／Schema、永続化、既存C0／C1成果は変更していない。`npm run typecheck:spikes`、対象14 Unit／Integration Test、対象ESLint、`git diff --check`が成功した。`PROJECT_ADMIN`はEligibility Reasonの解除主体としてContractへ追加したもので、Role catalogの追加ではない。R1受入後、PR #83修正後HeadのCIを確認する。
