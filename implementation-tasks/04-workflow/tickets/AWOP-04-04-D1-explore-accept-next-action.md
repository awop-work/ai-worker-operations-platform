# AWOP-04-04-D1: Explore受理と次処理DONE条件

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.3〜7.4、`requirements/13-decisions.md` A-17
- 対応AC：AC-16
- 親チケット：AWOP-04-04
- 依存：AWOP-04-04-D0、AWOP-04-03
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/workflow/explore-result-acceptance/`（新規。D0 Resultを現在のExplore Task／Executionへ結び付け、Supervisor受理と次処理を検査・保存する。`IMPLEMENTATION`を選ぶ場合は承認済みTask Planから別のImplementation Taskを作る）
- `src/control-server/task-assignment/task-state-repository.ts`（ExploreのDONE条件を既存のTask `doneConditions`へ保存し、DONE遷移と原子的に適用する）
- `tests/unit/awop-04-04-d1-explore-accept-next-action.test.ts`
- `tests/integration/awop-04-04-d1/explore-accept-next-action.test.ts`

実装は上記のRepository相対Pathに限定する。D0 Command／Result、他Task種別の遷移、Task Plan共通Repository、Prisma Schema／Migration、API、Runner、Human Gate実処理、Git／Map、画面、共有設定、他Ticket、親Ticket、Ticket状態は変更しない。既存のTask `doneConditions`とEvidence保存モデルを使い、新しい永続Schemaを追加しない。ResultのEvidence不足、調査限界のない完了、未決定の次処理、旧ExecutionのResultをDONEへ適用しない。

## Group実行Context

- Canonical Group：`AWOP-04-04+AWOP-04-06+AWOP-04-07`
- Integration target：`awop-control-plane:main`（開始Base SHA：`e0ae6f9134ad57e8180c05892224ff87d9c898ba`）
- Group Branch：`coordination/awop-04-04-04-06-20260915`
- Branch owner：Coordinator
- Group Worktree：Agent Tooling管理のcontrol-plane Session Worktree
- Child Ticket：`AWOP-04-04-D1`。D0受入済み。受入後に同じ親を確認する
- 並行境界：`AWOP-04-06-D1`のValidation Result Source／Unit Test、および`AWOP-04-07-D0`のEvaluator Contract／Testsとは別のExplore Acceptance Source／Testsだけを変更する

## 目的

Explore ResultとSupervisorの次処理決定を保存し、受理済みで必要条件を満たしたExplore TaskだけをDONEにする。

## 対象

- [x] 現在のTask／Executionに一致するExplore ResultとSupervisor受理、次処理を保存する
- [x] Implementation、追加Explore、Human Gate、対応不要を次処理として扱う
- [x] 調査不足／Evidence不足時のDONEを拒否する
- [x] 実装が必要なら別Implementation Taskを作る

## 受け入れ条件

- [x] 現在のExecutionに一致する結果をSupervisorが受理し、次処理を決めるまでDONEにしない
- [x] 調査限界と未確認事項をEvidence付きで提出した場合は原因未特定でも正常終了できる
- [x] Explore DONEへGit統合条件を要求しない
- [x] `IMPLEMENTATION`を選んだ場合はExplore Taskとは別のImplementation Taskを作る

## 検証

- [x] Explore受理／DONE条件のUnit Test（Attempt 08: 12/12）
- [x] Workflow Integration Test（専用`awop_test` DB: 7/7、失敗／Skipなし）
- [x] Evidence不足、次処理未決定、旧Execution Resultの否定Test

## Coordinator実行記録

Attempt 01は専用`local-test-db`環境を安全に用意できずCodex起動前に停止し、変更はない。

Attempt 02は`completed`。Unit 10件、D0／D1 focused Test 19件、既存Task lifecycle Test 17件、対象ESLint、`db:validate`、`git diff --check`は成功。Coordinator reviewでは、D1のIntegration Testがin-memory transaction／Repository doublesを使い、実Prisma TransactionでのEvidence／Task永続化とExplore DONEの原子的適用を確認していないことを確認した。PersistenceとTransactionを伴うTicket Gateなので、Mockを実DB Evidenceの代わりにせず、専用Test DBを使うIntegration Testを追加・実行するまで`IN_PROGRESS`を維持する。

Evidence: `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-04-D1/20260915T075641Z-worker-1-attempt-02.md`; Runtime実差分の`src/control-server/workflow/explore-result-acceptance/`、`src/control-server/task-assignment/task-state-repository.ts`、D1 Unit／Integration Test。

Attempt 03は`partial`。専用DB Integration Testを追加し、D1 Unit 8件、非DB Integration 2件、対象ESLint、`db:validate`、`git diff --check`は成功。Worker Hostに安全なDB接続設定がなく、DB Gate 4件はSkip。Coordinatorが専用loopback `awop_test`で実行したDB Gateでは、正常系・Rollback・stale Executionの3件すべてが`EXPLORE_RESULT_ACCEPTANCE_PERSISTENCE_ERROR`で失敗した。実DB経路の原因を修正し、Coordinatorが再検証するまで`IN_PROGRESS`を維持する。

Evidence: `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-04-D1/20260915T083002Z-worker-1-attempt-03.md`; Coordinator実行のD1専用DB Integration（3件失敗、Skipなし）。

Attempt 04は`partial`。Prisma TransactionとTaskPlan delegateのreceiverを保つ修正を行い、D1 Unit 9件、非DB Integration 2件、対象ESLint、`db:validate`、差分確認は成功。Worker HostではDB Gate 4件をSkipし、Control-plane TypeScript検査は既存の生成Prisma ClientにTask State model fieldsがないため失敗した。Coordinatorが同じGroup Worktreeへ専用`awop_test` DB Gateを再実行した結果、非DB 3件は成功したが、正常系・Rollback・stale ExecutionのDB 3件は同じ`EXPLORE_RESULT_ACCEPTANCE_PERSISTENCE_ERROR`で失敗し、Skipはなかった。receiver修正後もDB failureが残るため修正依頼し、Attempt 05をworker-1へ`none` profile／`control-plane`で再dispatchした。

Evidence: `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-04-D1/20260915T085502Z-worker-1-attempt-04.md`; Coordinator実行のD1専用DB Integration（3件失敗、Skipなし）。

Attempt 05は`partial`。前回差分を引き継いでEOF空行を修正した。Typecheck、対象ESLint、`db:validate`、D1 Unit／非DB Integration 11件、`git diff --check`は成功し、Worker環境ではDB Integration 4件がSkip。Reportを回収し、Runtime上は`REVIEW / partial`。Workerは生成済みPrisma ClientのTask runtime fields不足を原因として報告したため、CoordinatorがGroup Worktreeで`db:generate`を実行した。専用loopback `awop_test`でCoordinatorがD1 compiled Integrationを実行し、正常受理、Rollback、stale Executionを含む6件がすべて成功、失敗／Skipは0件。Attempt outcomeは`partial`のためLifecycle上まだ受入できず、同じ差分の局所再確認と`completed` Reportをworker-2へ依頼した。Ticketは`IN_PROGRESS`を維持する。

Attempt 06はworker-2の`completed` Reportで回収。差分にSource変更はなく、TypeScript検査、compiled build、D1 Unit／非DB Integration 11件、対象ESLint、`db:validate`、`git diff --check`が成功。Coordinator専用loopback `awop_test` DB Gateは同一Source Snapshotで6/6成功、失敗／Skipなし。

Coordinator受入レビューでは、Acceptanceが個別Evidenceと`doneConditions`のboolean／`nextAction`だけを保存し、Explore Resultの`facts`、`hypotheses`、`unknowns`、`investigationTarget`、`expectedEvidence`、`readScope`、`writeCandidates`、`dependencies`を受理後に参照できる永続化先がないことを確認した。Resultを保存する本TicketのTarget／親ACを満たさないためAttempt 06は受入せず、既存Evidence／Taskモデルの範囲内で永続化し、DB Integrationで内容を検証するよう修正依頼。Schema／MigrationやWrite Scopeの拡張は行わない。

Evidence: `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-04-D1/20260915T100854Z-worker-2-attempt-06.md`; Runtimeの`src/control-server/workflow/explore-result-acceptance/`、`src/control-server/task-assignment/task-state-repository.ts`、D1 Unit／Integration Test。

Attempt 07は上記のResult永続化とDB Integration Assertionを対象にworker-2へ再Dispatch。worker-1のAWOP-04-07-D1 Attempt 01とはWrite Scopeが重複しない。

Attempt 07は`partial`で回収。Coordinatorが同一Source Snapshotのcompiled D1 Integrationを専用loopback `awop_test`で実行し、正常受理（追加Result payload保存assertionを含む）、Rollback、stale Executionを含む6件が成功、失敗／Skipは0件。Worker側のTypecheck、compiled build、Unit／非DB Integration 20件、ESLint、`db:validate`、`git diff --check`も成功。

Coordinator reviewでは、Result payloadの`facts`／`hypotheses`／`unknowns`／`investigationTarget`／`expectedEvidence`／`dependencies`が秘密値・絶対Pathの検査を通らず`safeSummary`へ保存されることを確認した。既存のprivacy checkはEvidence itemの`summary`のみ対象。さらに全Result payloadを各Evidence rowへ複製しており、入力上限（各配列最大256要素、文字列最大8192文字）に対し書込量がEvidence件数倍になる。全永続化Textを安全検査し、snapshotを重複保存せずboundedな形で保持するよう依頼する。Ticketは`IN_PROGRESS`を維持。

Evidence: `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-04-D1/20260915T102210Z-worker-2-attempt-07.md`; Coordinator専用DB Integration 6/6成功。

Attempt 08はprivacy検査、Result snapshotの重複／サイズ抑制と否定Testを対象にworker-1へ再Dispatch。Worker Reportでは全Result textのSecret／絶対Path検査、1 MiB JSON境界、Evidence snapshotの重複排除、canonical Evidence IDによるidempotencyを実装し、Schema／Migrationは変更していない。

Evidence: `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-04-D1/20260915T104841Z-worker-1-attempt-08.md`。

## Coordinator受入記録

Attempt 08のReport、Write Scope、実差分を照合し、Task／Execution trace、明示的な次処理、Evidence付きのbounded stop、別Implementation Task作成、Result snapshotの永続化とprivacy境界を確認した。TypeScript検査、compiled build、Unit 12/12、ESLint、`db:validate`、差分検査は成功。Coordinatorが同じSource Snapshotのcompiled Integrationを専用loopback `awop_test`で実行し、正常受理、Evidence／次Task永続化、Rollback、stale Execution、unsafe textを含む7/7が成功、失敗／Skipなし。Result全体は1 MiB以下に制限され、各Evidence rowにsnapshotを複製しない。Schema／MigrationやGit統合条件の変更はないため、ACと必須Gateを満たす。

Evidence: Attempt 08 Summary、Coordinator実行のAWOP-04-04-D1専用DB Integration（7/7成功、Skipなし）、Runtime実差分の`explore-result-acceptance/`、`task-state-repository.ts`、D1 Unit／Integration Test。
