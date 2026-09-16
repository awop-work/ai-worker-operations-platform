# AWOP-04-09-D1: Commit結果照合と通知喪失Reconcile

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.7、`requirements/13-decisions.md` A-23
- 対応AC：AC-13
- 親チケット：AWOP-04-09
- 依存：AWOP-04-09-D0
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/workflow/finalizer/`（D0のCommit Command契約と既存Command Result／Task StateのPortを利用し、Commit SHA・Snapshot・内容識別子の照合、通知喪失時の実状態照合要求、WAITING理由分類、重複Command判定だけを扱う。既存Operation Journal／Command Result Repositoryの保存契約は複製しない）
- `tests/unit/awop-04-09-d1-commit-result-reconcile.test.ts`

上記Pathだけを変更する。Git process／Worktree操作、Runner本体、Operation Journalの実装、Prisma Schema／Migration、Remote操作、Push／Draft PR、画面、Ticket状態は変更しない。D0のCommit Commandの意味を変更せず、追加の永続化が必要な場合は既存Portを利用する。

## 目的

Commit SHAと内容照合結果を保存し、結果通知喪失時は同じCommitを再実行せず実状態照合へ切り替える。

## 対象

- [x] Commit SHAと対象内容照合結果を保存する
- [x] 通知喪失時に照合要求へ送る
- [x] 不一致、認証Error、想定外差分をWAITING理由へする
- [x] 重複Commandを冪等化する

## 受け入れ条件

- [x] 結果不明時にCommitを無条件再実行しない
- [x] Commit結果からSnapshotと内容を追跡できる
- [x] Git Wrapper Frameworkを追加しない

## 検証

- [x] Snapshot不一致、重複、通知喪失否定Test

## Coordinator開始確認（2026-09-17）

D0は`DONE`で、D0のCommit Command契約とFocused Testを確認済みである。AWOP-05-06のOperation Journal／冪等受信とAWOP-05-09の再接続時Git外部操作照合は`DONE`であり、D1は既存のControl Plane Command Result／Task State境界を利用して結果照合を実装する。新規Schema／Migrationは不要と判断し、まず`none`／`control-plane`で契約・判定・否定Testを進める。

## Coordinator Acceptance（2026-09-17）

Collected `worker-host/worker-1/AWOP-04-09-D1/attempt-01/coordination-report.json` after inspecting the completed report. The three reported Runtime paths are within this Ticket's Write Scope. The focused D1, D0, and existing Snapshot Guard tests passed together (16 tests); the changed-path ESLint check passed, and the worker's `git diff --check` plus the Coordinator's untracked-file whitespace checks produced no errors. Repository-wide Control Plane typecheck and compiled build still fail only on pre-existing Prisma/generated-model diagnostics in unrelated paths, with no diagnostics for the D1/D0 finalizer paths. Commit SHA, Snapshot/content identity tracking, duplicate handling, WAITING classifications, and notification-loss reconciliation were verified. No Git process, Git Wrapper Framework, Operation Journal, Schema/Migration, Remote, Push, Draft PR, or UI implementation was added. `_accept AWOP-04-09-D1` completed successfully; the formal Ticket is `DONE`.
