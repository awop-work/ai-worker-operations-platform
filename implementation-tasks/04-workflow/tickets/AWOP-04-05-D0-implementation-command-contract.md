# AWOP-04-05-D0: Implementation Worker Command Contract

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/04-workflow.md` 7.5、7.8、`requirements/03-request-contract.md` 6.4
- 対応AC：AC-02、AC-06
- 親チケット：AWOP-04-05
- 依存：AWOP-04-02、AWOP-03-06、領域05 Runner契約、領域06 Claim契約
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/workflow/implementation-worker-command/`（Implementation Worker Commandの型、入力検査、許可範囲のControl Server-owned契約。既存の`execution-management.ts`、`worker-launch-gate.ts`、領域05／06の実装は変更しない）
- `tests/unit/awop-04-05-d0-implementation-command-contract.test.ts`

実装時はこのRepository相対Pathの範囲だけを変更する。領域05のRunner process／Worktree操作と領域06のClaim／Lease／Reservation操作は既存契約の入力として扱い、再実装しない。

## 目的

Implementation Worker CommandへTask、Execution、Assignee、Runner、Worktree、Contract Versionと許可範囲を固定する。

## 対象

- [x] Task、Execution、Assignee、Runner、Worktree参照を固定する
- [x] Task Contract Version、Task Plan、必要Validationを含める
- [x] 実行範囲、書込対象、禁止領域を明示する

## 受け入れ条件

- [x] Claim／Lease有効ExecutionだけがCommandを受け取る
- [x] Task用Worktreeと承認範囲を追跡できる
- [x] Agent Frameworkを追加せず型で実行許可を表す

## 検証

- [x] Command Schema Unit Test

## Coordinator受入記録（2026-09-14）

attempt-03のReport／Summaryと実差分を確認し、変更が本TicketのWrite Scope内の3Pathに限定されていることを照合した。Coordinator側でローカルProtocolソースを一時検証先へ解決したScoped TypeScript検査と専用Unit Test 5/5を実行し、Claim／Leaseの有効性、Task・Execution・Runner・Session・Restore Generationの同一性、Task Plan／Contractの承認範囲、Worktree、Validation Requirements、追加フィールド拒否を確認した。対象ESLint、`git diff --check`も成功し、外部接続・依存定義変更・Agent Framework追加はないため、D0を受入しTicketをDONEとした。
