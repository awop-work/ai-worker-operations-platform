# AWOP-04-01-D0: Task表示状態と内部工程Contract

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/03-request-contract.md` 5.1、`requirements/04-workflow.md` 7.1
- 対応AC：AC-02、AC-07、AC-08、AC-14
- 親チケット：AWOP-04-01
- 依存：AWOP-01-02、AWOP-01-03、AWOP-01-04、AWOP-01-05、AWOP-03-05

## Write Scope

- `src/control-server/task-assignment/task-state-contract.ts`（新規。表示状態と内部工程の型・Parser・定義）
- `src/control-server/task-assignment/queue/queue-contract.ts`（既存Queueが表示状態を参照する最小接続だけ）
- `prisma/models/task-workflow.prisma`（Taskの表示状態／内部工程と独立履歴のSchemaだけ）
- `prisma/migrations/00000000000028_awop_04_01_task_state_process_contract/`（新規前方Migrationだけ。既存Migrationは変更しない）
- `tests/unit/awop-04-01-D0-task-state-process-contract.test.ts`
- `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-01-D0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Taskの遷移適用、Version／Execution Guard、WAITING理由・解除条件、DONE判定、履歴Append、API、Claim／Lease／Runner、`claim-reservation/`、`package.json`、tsconfig、Ticket状態、`EXECUTION_ORDER.md`、領域READMEは変更しない。D0は後続D1が利用する状態／工程Contractと永続化Schemaの入力を固定し、遷移・履歴の業務適用はD1へ残す。

## Group実行Context（2026-09-11）

- Canonical Group：`AWOP-04-01`
- Integration target：`awop-control-plane:main`（開始Base SHA：`b32fc9eff6fea139efd9586fff047f86758ab2e1`）
- Group Branch：`coordination/awop-03-03-04-01-09-02`（同一control-plane Session Worktreeで、他GroupとはWrite Scopeを分離）
- Branch owner：Coordinator
- Group Worktree：Agent Tooling管理のcontrol-plane Session Worktree
- Child Task：`AWOP-04-01-D0`。D0受入後に同一GroupのD1、D2へ進む
- 並行境界：本GroupはTask状態Contract、`queue-contract.ts`、`task-workflow.prisma`、Migration `00000000000028`だけを予約し、Request ContractおよびCommand Outboxの領域とMigration `00000000000027`／`00000000000029`には書き込まない

## Coordinator Review（2026-09-11、Attempt 1）

Worker-2のReportを確認して`_collect`を実行した。D0の実差分はWrite Scope内で、Schema検証、Client生成、対象Lint、standalone TypeScript、Contract smoke check、Migration構造検査は成功している。固定`@awop/protocol`依存の取得に失敗したため対象TypeScript検査と専用Unit Testだけ未実行だが、これは実行環境の再試行可能な条件であり、Ticket固有の外部／先行依存Blockerではない。Ticketは`IN_PROGRESS`を維持し、依存取得可能な環境で不足2検証を同じSnapshotへ再実行する。

## 目的

利用者向けTask状態と内部工程を別Contractとして定義し、状態機械の入力を固定する。

## 対象

- [x] READY、IN_PROGRESS、WAITING、REVIEW、CANCELING、DONE、CANCELEDを定義する
- [x] SUPERVISING、EXPLORING、IMPLEMENTING、VERIFYING、REVIEWING、INTEGRATINGを定義する
- [x] 表示状態と内部工程を別Fieldとして保存できるSchemaを定義する

## 対象外

- 状態遷移の適用
- WAITING理由とDONE条件

## 受け入れ条件

- [x] 内部工程を利用者向け状態として扱わない
- [x] 表示状態と内部工程を独立して履歴化できる
- [x] 未定義の状態・工程を保存できない

## 検証

- [x] Schemaと状態定義のUnit Test

## Coordinator Acceptance（2026-09-11、Attempt 2）

Attempt 2のReport、Summary、実差分を突合した。変更はTask状態Contract、Queueの表示状態参照、Task／Executionの表示状態・内部工程履歴Schema、Migration、専用Unit Testの5Pathに限定されている。`npm run db:validate`、`npm run db:generate`、対象ESLint、`npm run typecheck:control-plane-tests`、`npm run build:control-plane-tests`、専用Unit Test 5件、`git diff --check`が成功し、表示状態と内部工程の語彙分離、独立履歴、未定義値を拒否するContract／DB制約を確認した。`npm ci`の固定Git依存取得失敗は既存Manifestを変更しておらず、受入対象の検証結果に未解決事項はない。Repository全体回帰は同一Groupの統合Snapshot／PR CIへ委譲する。
