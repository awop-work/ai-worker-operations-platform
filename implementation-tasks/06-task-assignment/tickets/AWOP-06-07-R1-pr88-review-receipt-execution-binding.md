# AWOP-06-07-R1: PR #88 Review修正（受領接続／Execution Result Binding）

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（レビュー追補。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) §8.6、[06 Task受領](../../../requirements/06-task-assignment.md) §9.1
- 対応AC：AWOP-06-07のAC-03、AC-19
- 親チケット：AWOP-06-07
- 対象Ticket：AWOP-06-07、AWOP-06-02-R1
- 対象PR：#88
- 依存：AWOP-06-02-R1

## Group実行Context

- Canonical Group：`AWOP-06-07`
- Integration target：`codex/awop-06-02-atomic-transaction`（PR #87。Merge後は`main`へ戻す）
- Base SHA：`ff6a25c7c3a42cbfa9795386fa5343a300650bc7`
- Group Branch：`codex/awop-06-07-runner-binding`
- Group Worktree：PR #88専用Worktree
- Branch owner：Coordinator
- Review開始時点のHead：`9b23df17c71c9442f6b13a049501efd012977054`
- PR：[#88](https://github.com/ka-akehi/ai-worker-operations-platform/pull/88)

## 目的

PR #88のRunner選択結果を実際の受領Transactionへ接続し、Lease／ExecutionとResult認可を、選択Runner・Session・Restore Generation・Execution IDを含む一つの確定Identityへ固定する。

## レビュー指摘と仕様突合

- AWOP-06-07の目的と`requirements/06-task-assignment.md` §9.1は、選択したRunnerでTaskを実行し、LeaseとExecutionをそのRunnerへ固定する。選択結果を受領Transactionがconsumeしない現状は仕様と矛盾する。
- `requirements/05-local-runner.md` §8.6はResultごとにExecution対応を確認し、stale Executionの更新を拒否する。Execution IDを照合しない現状は仕様と矛盾する。

## Write Scope

- `src/control-server/task-assignment/runner-selection/`
- `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts`（選択済みBindingのconsumeと確定Execution Identityへの接続だけ）
- `tests/unit/awop-06-07-runner-binding.test.ts`
- `tests/integration/awop-06-07-runner-binding.test.ts`
- `tests/unit/awop-06-02-C1-command-outbox-transaction.test.ts`（受領入力境界の最小追随だけ）
- `tests/unit/awop-06-02-C2-claim-failure-recovery.test.ts`（受領入力境界の最小追随だけ）
- `tests/integration/awop-06-02-claim-reservation-transaction.test.ts`（受領入力境界の最小追随だけ）
- `tests/integration/awop-06-02-C1-command-outbox-transaction.test.ts`（受領入力境界の最小追随だけ）
- `tests/integration/awop-06-02-C2-claim-failure-recovery.test.ts`（受領入力境界の最小追随だけ）
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-07-R1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

Schema／Migration、Eligibility規則、Runner永続化、Local Runner transport、API、UI、共有設定、`package.json`、tsconfig、既存Summary、Ticket状態、領域README、`EXECUTION_ORDER.md`は変更しない。別Runnerへの移行や新しいResult処理は追加しない。

## 対象

- [x] `RunnerSelectionBinding`を受領Transactionがconsumeする単一の信頼境界を作る
- [x] Lease／ExecutionのRunner ID、Session ID、Restore Generationを選択Bindingだけから確定する
- [x] 受領で作成したExecution IDを含む確定BindingをResult認可へ渡す
- [x] ResultのProject／Repository／Task／Runner／Session／Restore Generation／Execution IDを全て照合する
- [x] 選択後のRunner差し替えとstale Execution Resultの回帰Testを追加する

## 受け入れ条件

- [x] 一User二Runnerの受領で、選択された一台のIdentityだけがLease／Execution／Command outboxへ保存される
- [x] callerが選択外Runner IDやSession IDを独立指定してLease／Executionを作成できない
- [x] 同じRunner・Session・TaskでもExecution IDが異なるResultを拒否する
- [x] 正しい確定Execution Identityだけを受け入れ、別Runner／旧Session／旧Restore Generationの既存拒否を維持する
- [x] 変更がWrite Scope内で、AWOP-06-02-R1のCommand／Reservation修正を後退させない

## 検証

- [x] AWOP-06-07対象Unit Test
- [x] 一User二Runnerの受領Transaction Integration Test
- [x] 選択Runner差し替え、stale Execution、旧Session／Generationの否定系
- [x] 変更対象Source／TestのTypecheckとESLint
- [x] `git diff --check`

## 実装メモ

Execution IDはRunner選択時ではなく受領TransactionでExecutionを作成した後に確定する。選択前Bindingと確定後Bindingを混同せず、Result認可は確定後Identityを受け取る。PR #88はPR #87へstackし、PR差分にAWOP-06-02本体の既存Commitを重複表示させない。

## Coordinator Review

- Worker Report：attempt 1、attempt 2とも回収済み。attempt 2で外部入力Bindingを境界所有の凍結snapshotへ固定した。
- 差分確認：変更はTicketのWrite Scope内。Dispatch用の一時Coordination差分は除去済み。
- 対象Validation：AWOP-06-07およびAWOP-06-02関連Unit／非DB Integration 27件成功、Typecheck／ESLint／`git diff --check`成功。
- DB Integration Gate：専用一時schemaへ全21 Migrationを適用し、対象12件すべて成功。一時schemaは終了時に削除済み。
- 受け入れ判断：対象、受け入れ条件、検証を満たす。
