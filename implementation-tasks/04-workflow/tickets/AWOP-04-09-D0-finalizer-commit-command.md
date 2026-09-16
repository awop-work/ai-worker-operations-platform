# AWOP-04-09-D0: Finalizer Commit Command Contract

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.7、`requirements/13-decisions.md` A-23、B-05
- 対応AC：AC-13
- 親チケット：AWOP-04-09
- 依存：AWOP-04-08、領域05のFinalizer Runner契約
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/workflow/finalizer/`（新規。Project単位の自動Commit設定、Snapshot一致、共通Commit Command契約だけを扱う）
- `tests/unit/awop-04-09-d0-finalizer-commit-command.test.ts`

上記Pathだけを変更する。Git process／Worktree操作、Runner本体、Operation Journalの永続化、Remote操作、画面、Push／Draft PR、Ticket状態は変更しない。

## Coordinator開始確認（2026-09-16）

AWOP-04-08は`DONE`で、検証Snapshotの同一性とFinalizer開始前のstale Guardが受入済みである。領域05のOperation Journal／冪等受信（AWOP-05-06）とCheckpoint／再接続／Git外部操作の照合契約（AWOP-05-09）も`DONE`であり、D0が参照するRunner側の既存契約Gateを満たす。B-05 Revision 1は確定済みで、D0は外部Git Serviceへ接続せずCommand契約と安全な発行判定だけを実装する。

## 目的

有効SnapshotとWorktree内容が一致する場合だけ、自動／手動共通のCommit Commandを生成する。

## B-05 Revision 1反映

- 通常Projectの自動Commit初期値はOFF、Demo ProjectはONとする。設定はProject単位の独立した値として扱う。
- OFFでもTask AssigneeによるWebからの手動Commitを禁止せず、自動実行と同じFinalizerのSnapshot照合、Operation ID、再送、Audit、安全停止を適用する。
- 通常Projectで明示設定される前は自動Commitを開始せず、後段設定でCommitを自動補完または迂回しない。

## 対象

- [ ] Projectの自動Commit設定を読む
- [ ] 共通Commit Commandを生成する
- [ ] Operation ID、Snapshot ID、Repository、Branch、期待内容を固定する
- [ ] Commit前にSnapshot一致結果を要求する

## 受け入れ条件

- [ ] 有効Snapshot一致時だけCommit Commandを発行する
- [ ] 自動／手動で同じ検査とOperation ID経路を使う
- [ ] 想定外差分を外部書込み前に停止する

## 検証

- [x] Command契約Unit Test

## Coordinator Acceptance（2026-09-17）

Collected `worker-host/worker-1/AWOP-04-09-D0/attempt-01/coordination-report.json` after inspecting the completed report. The three reported Runtime paths are within this Ticket's Write Scope. The matching-Snapshot, automatic/manual shared path, B-05 default, Project／Repository／base Commit identity, and stale-content safety cases were verified by the focused 10-test run. The focused ESLint check and `git diff --check` passed. The repository-wide Control Plane test typecheck still reports pre-existing Prisma-generated type errors in unrelated files and reports no diagnostics for the D0 files. No external Git write, Runner implementation, Journal persistence, or Remote operation was added. `_accept AWOP-04-09-D0` completed successfully; the formal Ticket is `DONE`.
