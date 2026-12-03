# AWOP-04-06-D0: Validation Command Contract

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/04-workflow.md` 7.6
- 対応AC：AC-02、AC-13
- 親チケット：AWOP-04-06
- 依存：AWOP-04-05
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/workflow/validation-command/`（新規。ContractのValidation、Repository、基準Commit、Execution、内容識別子、Contract Versionを固定するCommand Schemaだけ）
- `tests/unit/awop-04-06-d0-validation-command-contract.test.ts`

実装は上記のRepository相対Pathに限定する。既存Implementation Worker Command／Result、Verifier結果、Execution Management、Persistence／Schema／Migration、API、Process起動、`.github`、共有設定、他Ticket、親Ticket、Ticket状態は変更しない。ContractにないValidation対象へ広げず、汎用CI基盤を追加しない。検証は専用Command Schema Unit Testに限定し、結果判定はD1へ残す。

## Group実行Context

- Canonical Group：`AWOP-04-04+AWOP-04-06`
- Integration target：`awop-control-plane:main`（開始Base SHA：`e0ae6f9134ad57e8180c05892224ff87d9c898ba`）
- Group Branch：`coordination/awop-04-04-04-06-20260915`
- Branch owner：Coordinator
- Group Worktree：Agent Tooling管理のcontrol-plane Session Worktree
- Child Ticket：`AWOP-04-06-D0`。D0受入後に同じ親のD1へ進む
- 並行境界：`AWOP-04-04-D0`とは異なるValidation Command Sourceと専用Unit Testだけを変更し、共有設定・Implementation Worker契約・Persistenceを変更しない

## 目的

Contractで要求されたValidationと検証対象SnapshotをVerifier Commandへ固定する。

## 対象

- [x] 必須ValidationをCommandへ固定する
- [x] Repository、基準Commit、Execution、内容識別子、Contract Versionを記録する
- [x] Validation種別と実行対象を構造化する

## 受け入れ条件

- [x] 対象内容とContract Versionを追跡できる
- [x] Contractにない対象へVerifierを広げない
- [x] 汎用CI基盤を新設しない

## 検証

- [x] Command Schema Unit Test

## Coordinator確認（2026-09-15）

Attempt 02のReportと3つの変更Pathを照合し、CommandがContractのValidation要件とRepositoryを越えず、Repository、基準Commit、Execution、内容識別子、Contract Versionを追跡できることを確認した。専用Schema Unit Test 4件、対象コードのTypeScript検査、ESLint、`git diff --check`は成功。`npm run typecheck:control-plane-tests`は共有`@awop/protocol`の型定義不足と既存Prisma生成型との不整合で失敗した。Ticket必須の検証は成功している。

Evidence: `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-06-D0/20260915T062124Z-worker-2-attempt-02.md`; Runtime実差分の`src/control-server/workflow/validation-command/`、`tests/unit/awop-04-06-d0-validation-command-contract.test.ts`。
