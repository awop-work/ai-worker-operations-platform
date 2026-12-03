# AWOP-04-01-D1: Task遷移Guardと履歴

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/03-request-contract.md` 5.1、`requirements/04-workflow.md` 7.1
- 対応AC：AC-02、AC-07、AC-08、AC-14
- 親チケット：AWOP-04-01
- 依存：AWOP-04-01-D0

## Write Scope

- `src/control-server/task-assignment/task-state-transition.ts`（新規。Task種別ごとの許可遷移、Version／Execution／操作者の入力契約と判定）
- `src/control-server/task-assignment/task-state-repository.ts`（新規。Control Server専用のTask更新と表示状態／内部工程履歴AppendのTransaction境界）
- `tests/unit/awop-04-01-D1-transition-guard-history.test.ts`
- `tests/integration/awop-04-01-D1-transition-guard-history.test.ts`
- `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-01-D1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

D0で確定した`task-state-contract.ts`、`task-workflow.prisma`の履歴Schema、Migration `00000000000028`は読み取り・利用のみとし、既存履歴SchemaやMigrationを変更しない。`queue/`、`claim-reservation/`、Runner／Lease、API、Human Gate、Cancel、WAITING解除・DONE条件（D2）、`package.json`、tsconfig、Ticket状態、`EXECUTION_ORDER.md`、領域READMEは変更しない。RunnerやWorkerからの直接状態更新を受け付けないServer側境界をこのScope内で固定し、D2が同じRepositoryを利用する。

## Group実行Context（2026-09-11）

- Canonical Group：`AWOP-04-01`
- Integration target：`awop-control-plane:main`（開始Base SHA：`b32fc9eff6fea139efd9586fff047f86758ab2e1`）
- Group Branch：`coordination/awop-03-03-04-01-09-02`（同一control-plane Session Worktreeで、他GroupとはWrite Scopeを分離）
- Branch owner：Coordinator
- Group Worktree：Agent Tooling管理のcontrol-plane Session Worktree
- Child Task：`AWOP-04-01-D1`。D0受入済み。D1受入後に同一GroupのD2へ進む
- 並行境界：本GroupはTask遷移判定、Server側更新／履歴Append、D1専用Testだけを予約し、D0のContract／Schema、D2のWAITING／DONE業務処理、Claim／Runnerの実行経路には書き込まない

## 目的

Task種別ごとの許可遷移とVersion／Execution GuardをControl Serverだけが適用する境界を実装する。

## 対象

- [x] Task種別ごとの許可遷移表を実装する
- [x] 期待Version、操作者、現在Executionを遷移前に検査する
- [x] 状態と内部工程の変更履歴を保存する
- [x] RunnerやWorkerからの直接状態更新を拒否する

## 対象外

- Human GateとCancelの判断規則
- WAITING解除条件のDomain処理

## 受け入れ条件

- [x] 許可遷移だけをControl Serverが適用できる
- [x] 古いVersionと旧Executionからの遷移を拒否する
- [x] 二重更新で履歴を重複適用しない

## 検証

- [x] 表駆動状態遷移Test
- [x] stale Version、旧Execution、二重更新の否定Test

## Coordinator Acceptance（2026-09-11、Attempt 1）

Worker-2のReport、Summary、実差分を突合した。変更はTask種別ごとの遷移判定、Control Server専用のVersion／Execution／操作者Guard、Task状態と内部工程履歴のTransaction Append、およびD1専用Unit／Integration Testの4Pathに限定されている。`npm run typecheck:control-plane-tests`、`npm run build:control-plane-tests`、D1専用Unit Test 4件、対象ESLint、`git diff --check`が成功した。Coordinatorが同一Group Snapshotへ専用の`awop_test` Database Integrationを実行し、D1のTransaction／履歴Append Test 1件が成功した。D0のContract／Schemaを利用し、Runner／Workerの直接更新、D2のWAITING解除／DONE条件、Human Gate／Cancelの範囲へ変更を広げていない。Repository全体回帰は同一Groupの統合Snapshot／PR CIへ委譲する。
