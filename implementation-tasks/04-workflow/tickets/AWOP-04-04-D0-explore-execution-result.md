# AWOP-04-04-D0: Explore ExecutionとResult Contract

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.3〜7.4、`requirements/13-decisions.md` A-17
- 対応AC：AC-16
- 親チケット：AWOP-04-04
- 依存：AWOP-04-02、AWOP-04-03、AWOP-03-05
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/workflow/explore-worker-command/`（新規。既存Task／Claim／Execution／状態履歴契約を入力に使う、読み取り専用Explore実行Commandの型と検査）
- `src/control-server/workflow/explore-worker-result/`（新規。事実、仮説、未確認事項、Evidence、読み取り範囲、書き込み候補、依存関係を分けるResult契約）
- `tests/unit/awop-04-04-d0-explore-execution-result.test.ts`
- `tests/integration/awop-04-04-d0/explore-execution-result.test.ts`

実装は上記のRepository相対Pathに限定する。既存のTask／Claim／Execution／状態履歴、Supervisor、Implementation Worker契約、Persistence／Schema／Migration、API、Runner、共有設定、他Ticket、親Ticket、Ticket状態は変更しない。Explore Commandは既存契約を再利用し、書込み、Commit、Push、Remote統合、Baseline Map更新を要求しない。調査結果のSupervisor受理とDONE判定はD1に残す。

## Group実行Context

- Canonical Group：`AWOP-04-04+AWOP-04-06`
- Integration target：`awop-control-plane:main`（開始Base SHA：`e0ae6f9134ad57e8180c05892224ff87d9c898ba`）
- Group Branch：`coordination/awop-04-04-04-06-20260915`
- Branch owner：Coordinator
- Group Worktree：Agent Tooling管理のcontrol-plane Session Worktree
- Child Ticket：`AWOP-04-04-D0`。D0受入後に同じ親のD1へ進む
- 並行境界：`AWOP-04-06-D0`とは異なるCommand／Result Sourceと専用Testだけを変更し、共有設定・既存Lifecycle・Persistenceを変更しない

## 目的

Explore Taskを独立したClaim／Executionと読み取り専用実行契約、構造化Resultで表現する。

## 対象

- [x] Explore Task種別、Claim、Execution、状態履歴を実装する
- [x] 調査対象、読み取り範囲、期待Evidenceを実行契約へ固定する
- [x] 事実、仮説、未確認事項、Evidenceを区別するResult Schemaを定義する
- [x] 読み取り範囲、書き込み候補、依存関係をResultへ含める

## 対象外

- Supervisor受理後のDONE判定
- Code変更、Commit、Push

## 受け入れ条件

- [x] Explore Taskが独立ClaimとExecutionを持つ
- [x] 調査限界をEvidence付きで表現できる
- [x] Explore実行契約から書込みを要求しない

## 検証

- [x] Explore Contract Unit Test
- [x] Workflow Integration Test

## Coordinator確認（2026-09-15）

Reportと6つの変更Pathを照合し、Task／Claim／Execution／状態履歴と範囲の整合、構造化Result、読み取り専用制約をSourceと否定Testで確認した。Unit／Integration Test 9件、対象コードのstrict TypeScript検査、ESLint、`git diff --check`は成功。`npm run typecheck:control-plane-tests`は共有`@awop/protocol`の型定義不足と既存Prisma生成型との不整合で失敗した。Ticket必須の検証はすべて成功している。

Evidence: `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-04-D0/20260915T062035Z-worker-1-attempt-01.md`; Runtime実差分の`src/control-server/workflow/explore-worker-command/`、`src/control-server/workflow/explore-worker-result/`、`tests/unit/awop-04-04-d0-explore-execution-result.test.ts`、`tests/integration/awop-04-04-d0/explore-execution-result.test.ts`。
