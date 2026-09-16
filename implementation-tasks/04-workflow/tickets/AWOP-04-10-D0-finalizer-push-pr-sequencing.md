# AWOP-04-10-D0: Finalizer Push・Draft PR順序契約

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.7、`requirements/09-interface-and-artifacts.md` 15.1、`requirements/13-decisions.md` B-05
- 対応AC：AC-13、20.1共通安全確認
- 親チケット：AWOP-04-10
- 依存：AWOP-04-08、AWOP-04-09
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/workflow/finalizer/`（AWOP-04-09のCommit契約を利用し、Push／Draft PRの前段完了条件、順序、安全な自動／手動共通Commandだけを扱う）
- `tests/unit/awop-04-10-d0-finalizer-push-pr-sequencing.test.ts`

上記Pathだけを変更する。Git process／Worktree操作、Remote接続、Operation Journal、Schema／Migration、画面、Ticket状態は変更しない。Commit／Push／Draft PRの実操作は後続のRunner契約に委譲し、汎用Pipeline Engineは追加しない。

## Coordinator開始確認（2026-09-17）

AWOP-04-08とAWOP-04-09は`DONE`で、AWOP-04-09のCommit契約を利用できる。B-05 Revision 1の自動Push／Draft PR初期値と自動／手動共通経路を確認した。04-09の受入済みCommitをベースにした専用Group Branch `coordination/awop-04-10-20260917`上で、D0を`READY`へ昇格し、`none`／`control-plane`でworker-1へDispatchした。外部Git操作は実行せず、順序付きCommand契約と安全な前段判定だけを対象とする。

## 目的

Commit→Push→Draft PRの前段完了条件と自動／手動共通Command契約を固定する。

## B-05 Revision 1反映

- 通常Projectの自動PushとDraft PR自動作成は初期値をOFF、Demo Projectは三つのGit自動化設定をすべてONとする。三つはProject単位の独立設定として扱う。
- OFFでもTask AssigneeがWebから同じFinalizerを手動実行でき、自動／手動でSnapshot照合、Operation ID、再送、Audit、安全停止を共有する。
- Commit完了後だけPush、Push完了後だけDraft PRを許可し、後段だけをONにしても前段未完了を自動補完または迂回しない。通常Projectで明示設定される前は自動Git書込みを開始しない。

## 対象

- [x] 自動Push／Draft PR設定を読む
- [x] Commit完了後だけPush、Push完了後だけPRを許可する
- [x] Operation IDとSnapshotを各操作へ固定する
- [x] 自動／手動共通Commandを定義する

## 受け入れ条件

- [x] 前段未完了／内容不一致時に後段を開始しない
- [x] Draft PR後もTaskをREVIEWに留める
- [x] 汎用Pipeline Engineを追加しない

## 検証

- [x] 順序Contract Unit Test

## Coordinator Acceptance（2026-09-17）

Collected `worker-host/worker-1/AWOP-04-10-D0/attempt-01/coordination-report.json` after inspecting the completed report. The four reported Runtime paths are within this Ticket's Write Scope. The Coordinator reran the focused Snapshot／Commit／Push／Draft PR suite and confirmed 21 tests passed; changed-path ESLint and `git diff --check` passed. The D0 contract enforces Commit→Push→Draft PR ordering, fixes Operation ID／Snapshot／content identity on each command, shares automatic／manual handling, applies independent B-05 settings, stops on stale or mismatched predecessors, and keeps the Task in `REVIEW` after Draft PR. Repository-wide Control Plane typecheck and compiled build remain affected only by pre-existing Prisma/generated-model and unrelated diagnostics, with no diagnostics for the D0 paths. No Git process, Remote operation, Operation Journal, Schema／Migration, UI, or generic Pipeline Engine was added. `_accept AWOP-04-10-D0` completed successfully; the formal Ticket is `DONE`.
