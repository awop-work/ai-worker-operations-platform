# AWOP-06-03-R7: PR #91 最新main統合コンフリクト解消

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（PR統合追補。親Ticketの標準工数へ二重計上しない）
- 種別：PR統合Conflict Follow-up
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) §9.1〜9.3、[09 Interfaceと成果物](../../../requirements/09-interface-and-artifacts.md) §15.1
- 対応AC：AWOP-06-03のAC-03／AC-04、AWOP-06-04の完了済みContract、R5／R6のレビュー修正
- 親チケット：AWOP-06-03
- 対象PR：#91
- 依存：AWOP-06-03-R5、AWOP-06-03-R6、最新main `40b85334a9e946d91f74c2b2311b9221b9acd27f`

## Group実行Context

- Canonical Group：`AWOP-06-03`
- Integration target：`main`
- Base SHA：`40b85334a9e946d91f74c2b2311b9221b9acd27f`
- Group Branch：`coordination/awop-06-03`
- Group Worktree：`/private/tmp/awop-06-03-group`
- Branch owner：Coordinator
- Conflict開始時点のPR Head：`b6c83215e007e5b48b0e99ab96eab5f4df2cc2f2`
- PR：[#91](https://github.com/ka-akehi/ai-worker-operations-platform/pull/91)

## 目的

PR #90統合後の最新`main`をPR #91のGroup Branchへ通常のmergeで取り込み、README・親Ticket・Execution Order・Prisma baseline／table-definitionの競合を、#90と#91双方の確定済みContractを失わない形で解消する。Force push、履歴書換え、仕様変更は行わない。

## 仕様・競合確認

- 最新`main`はPR #90統合後の`40b8533`で、#90のR3／R4正式Ticket、Summary、Task Group source、Migration／Fixture契約を含む。
- PR #91側はR5／R6を`DONE`としており、Eligibility-first、同一operation replay、invalid `projectContext`の`assigneeUserId: null`を維持する必要がある。
- 3-way確認でREADME、`AWOP-06-04.md`、`EXECUTION_ORDER.md`、`tests/integration/prisma-baseline.test.ts`、`tests/integration/prisma-table-definitions.test.ts`が双方変更となっている。main側のR3／R4追加ファイルはRemote-onlyとして取り込む。

## Write Scope

- `implementation-tasks/06-task-assignment/README.md`
- `implementation-tasks/06-task-assignment/tickets/AWOP-06-04.md`
- `implementation-tasks/EXECUTION_ORDER.md`
- `tests/integration/prisma-baseline.test.ts`
- `tests/integration/prisma-table-definitions.test.ts`
- `implementation-tasks/06-task-assignment/tickets/AWOP-06-04-R3-pr90-invalid-project-context-provenance.md`（最新mainの追加を保持）
- `implementation-tasks/06-task-assignment/tickets/AWOP-06-04-R4-pr90-main-migration-integration.md`（最新mainの追加を保持）
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-04-R3/`（最新mainの追加Summaryを保持）
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-04-R4/`（最新mainの追加Summaryを保持）
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-03-R7/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

`src/`のR5／R6製品変更、Schema／Migration SQL、公開API、UI、package設定、tsconfig、既存Summary、親AWOP-06-03のR5／R6受入記録、`main`は変更しない。競合解消のために必要な行の統合だけを行い、既存Contractや履歴を削除・書換えしない。

## 対象

- [x] 最新`main`をGroup Branchへmergeし、unmerged pathとconflict markerを残さない
- [x] Area READMEと`EXECUTION_ORDER.md`に#90のR3／R4と#91のR5／R6を併記し、正式Ticket状態と矛盾させない
- [x] `AWOP-06-04.md`は#90の子Ticket／Summaryを保持し、親状態は変更後PR CI待ちの正本判断を壊さない
- [x] Prisma baseline／table-definitionはArtifact 20〜22、Task Assignee 23、Replay 24のcombined履歴とfixture／table shapeを同時に保持する
- [x] R5／R6のSource・Test・Acceptance Evidenceがmergeで欠落しない

## 受け入れ条件

- [x] `git status`にunmerged pathがなく、conflict marker検索が0件である
- [x] #90のR3／R4追加Ticket、Summary、README／親Ticket行、Prisma期待値を保持する
- [x] #91のR5／R6 Ticket、Summary、README／親Ticket行、Eligibility／provenance修正を保持する
- [x] 対象Prisma Integration、既存R5／R6の局所Unit、Typecheck、ESLint、`git diff --check`が成功する
- [x] merge commitをGroup BranchへPushし、PR #91 headがそのmerge commitになる（Force pushなし）

## 検証

- [x] `git diff --check`、conflict marker／unmerged path確認
- [x] `tests/integration/prisma-baseline.test.ts`、`tests/integration/prisma-table-definitions.test.ts`（Fresh DBまたはDB-disabled境界）
- [x] R5 same-task／overlap局所Integration、R6 child-task Group局所Integration
- [x] 変更対象Typecheck、ESLint
- [ ] 変更後PR #91 CI（Lint／Typecheck／Unit Test／Build）

## Coordinator受入Evidence（2026-09-08）

- Worker `worker-1 / attempt-01`（partial）と`attempt-02`（completed）のReportを収集し、実差分がWrite Scope内であること、unmerged pathとconflict markerがないことを確認した。
- `42c2130`を通常の2親マージコミットとして作成し、親 `b6c8321`（PR #91変更前Head）と `40b8533`（最新main）を保持した。対象ブランチへforceなしでPushし、PR #91 headを`42c2130`へ更新した。
- #90 R3／R4のTicket・SummaryとREADME／親Ticket行、#91 R5／R6のTicket・Summary、Eligibility／provenance修正を保持した。Prisma table-definitionはArtifact 20〜22、Task Assignee 23、Replay 24、`artifact_cleanup_recovery`を併記し、baselineのReplay snapshot検証を保持した。
- Fresh `awop_test`でPrisma baseline／table-definition 9/9、R5 same-task 8/8、R5 overlap 2/2、R6 child-task Group 7/7が成功した。repository-maintenance build、Worker報告のspikes Typecheck／対象ESLint、`git diff --check`も成功した。
- 変更後PR #91のRepository-wide CIは親TicketのPR Gateへ委譲し、R7固有の未解決事項はない。
