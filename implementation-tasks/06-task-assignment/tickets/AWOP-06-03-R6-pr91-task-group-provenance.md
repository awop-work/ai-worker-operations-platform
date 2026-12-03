# AWOP-06-03-R6: PR #91 Task Group不正ProjectContextのAssignee provenance

- 状態：DONE
- 優先度：P1
- 見積もり：1人日（再レビュー追補。親Ticketの標準工数へ二重計上しない）
- 種別：PR再レビュー修正Follow-up
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) §9.1〜9.3
- 対応AC：AWOP-06-04のAC-04、AWOP-06-04-R3の拒否結果契約
- 親チケット：AWOP-06-03
- 対象Ticket：AWOP-06-04-R3
- 対象PR：#91
- 依存：AWOP-06-04-R3

## Group実行Context

- Canonical Group：`AWOP-06-03`
- Integration target：`main`
- Base SHA：`52bcad350ca3c67cabddf6dc5fe2afc92285673b`
- Group Branch：`coordination/awop-06-03`
- Group Worktree：`/private/tmp/awop-06-03-group`
- Branch owner：Coordinator
- Review開始時点のHead：`09d4ca933cf0adfc209d6b5ca0c0af52dbf9ba08`
- PR：[#91](https://github.com/ka-akehi/ai-worker-operations-platform/pull/91)

## 目的

Task Groupの子Taskで`projectContext`形式検証に失敗した場合、current Assigneeを確認していないのにrequesterを`assigneeUserId`として拒否結果へ返さない。#90 R3で確定した`null` provenanceをPR #91にも反映する。

## レビュー指摘と仕様突合

- 要件9.1〜9.3は、受領者とTaskの明示Assigneeを別概念として扱い、子Taskごとの拒否理由とcurrent Assigneeを混同しないことを要求する。
- `child-task-receipt-transaction.ts`の`requireProjectContext`例外経路は、current AssigneeをDB確認していないにもかかわらず`actorUserId`由来の値を`assigneeUserId`へ返している。
- #90 R3の確定版はこの経路を`invalidChild(..., null)`へ修正しているため、#91のTask Group sourceにも同じ契約を反映する必要がある。

## Write Scope

- `src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts`
- `tests/unit/awop-06-04-child-task-receipt-transaction.test.ts`
- `tests/integration/awop-06-04-child-task-receipt-transaction.test.ts`（不正ProjectContext回帰に必要な最小変更だけ）
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-03-R6/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

Schema／Migration、単一Task Claim Transaction、Eligibility条件、公開APIの結果shape、UI、package設定、tsconfig、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。`actorUserId`を`assigneeUserId`の代替値にしない。追加Pathが必要な場合は実装を広げず、必要最小Pathと理由を`partial` ReportでCoordinatorへ返す。

## 対象

- [x] 不正ProjectContextの子Taskを`CHILD_TASK_RECEIPT_INVALID_INPUT`かつ`assigneeUserId: null`で拒否する
- [x] 不正ProjectContextのUnit／DB Integration回帰でrequesterをcurrent Assigneeとして返さないことを固定する
- [x] 既存のvalid cross-project、未割当、mismatch、後続失敗、兄弟Task独立性の契約を維持する

## 受け入れ条件

- [x] `requireProjectContext`失敗時にrequesterが`ChildTaskReceiptRejected.assigneeUserId`へ残らない
- [x] 不正ProjectContextを含む子Taskが有効な兄弟Taskの成功と独立してrollbackされる
- [x] 変更がWrite Scope内で、対象Unit／Integration、Typecheck、ESLint、`git diff --check`が成功する

## 検証

- [x] 不正ProjectContextのUnit Test
- [x] 子Task受領Integration Test（DB有効時）
- [x] 変更対象Typecheck、ESLint
- [x] `git diff --check`

## Coordinator受入Evidence（2026-09-08）

- Report `worker-2 / attempt-02`を収集し、変更PathがWrite Scope内であることを確認した。
- `npm run typecheck:spikes`、対象3ファイルのESLint、`npm run build:spikes`、対象Unit 12件、`git diff --check`が成功した。
- 専用Postgresの`awop_test`で子Task Group Integration 7/7（不正ProjectContextの`assigneeUserId: null`と兄弟成功を含む）が成功した。
- Repository全体Full Checkと変更後PR CIはGroup統合／PR Gateへ委譲し、Ticket固有の未解決事項はない。
