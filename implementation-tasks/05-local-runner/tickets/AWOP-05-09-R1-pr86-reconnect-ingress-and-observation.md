# AWOP-05-09-R1: PR #86 再接続受信Gate・Remote観測・Journal履歴修正

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（PR #86レビュー追補）
- 種別：受け入れレビュー追補
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6、[13 Decisions](../../../requirements/13-decisions.md) A-10
- 対応AC：AC-07、AC-08、AC-17、AC-18
- 親チケット：AWOP-05-09
- 対象Ticket：AWOP-05-09-C1、AWOP-05-09-C2、AWOP-05-09-C3
- 依存：AWOP-05-09-C0〜C3
- 対象PR：#86

## 目的

Lease喪失後から再接続照合完了まで、実際の`RunnerTaskIngress`をfail-closedに保つ。Remote操作は実状態を確認できた場合だけ成功とし、旧Executionの終端Journal履歴を次のExecutionの不一致へ誤分類せず、安全な新Execution再開へつなぐ。

## Write Scope

- `src/local-runner/runner-task-ingress.ts`
- `src/local-runner/reconnect-reconcile.ts`
- `tests/unit/awop-05-09-reconnect-reconcile.test.ts`
- `tests/integration/awop-05-09-reconnect-reconcile.test.ts`
- `tests/integration/awop-05-09-recovery-fault-injection.test.ts`（既存のstale Result／fault回帰に必要な最小変更だけ）
- `tests/integration/awop-05-08-runner-boundary-composition.test.ts`（同一Ingressの実Command経路を確認する最小変更だけ）
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-09-R1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Checkpoint schema、Lease watchdogの閾値、process停止、Cancel後整理、Server API／Schema／Migration、Host bootstrap、Package、共有tsconfig、Ticket status、親Ticket、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。新しいIngressや並列の受信可否状態を追加せず、既存の実`RunnerTaskIngress`を照合境界へ接続する。追加Pathが必要な場合は実装を広げず、必要最小Pathと理由を`partial` ReportでCoordinatorへ返す。

## Start Gate（2026-09-06）

- Group：AWOP-05-09
- Integration target：`main`
- Group Branch：`awop-05-09-recovery`
- Base Snapshot：PR #86 Head `8999634`
- 依存確認：AWOP-05-09-C0〜C3は実差分、Acceptance Criteria、局所ValidationをCoordinatorが確認して`DONE`。本Ticketはその受け入れレビュー追補であり、既存子Ticketを巻き戻さない。
- 要件確認：`requirements/05-local-runner.md`節8.4はLease喪失時の新規Command停止と再接続後の安全照合、`requirements/13-decisions.md` A-10はGit外部操作のRepository／Remote実状態確認を要求する。
- 競合確認：同時実行中のWorker Ticketはなく、本TicketのWrite Scopeと重複する`IN_PROGRESS`／`BLOCKED` Ticketはない。
- 外部操作：GitHub PR #86のレビュー確認と修正Headのpushは利用者が明示的に依頼済み。Workerは外部操作せず、Coordinatorが最終Snapshot確認後にpushする。

## 対象

- [x] Lease喪失から照合中、`WAITING`、失敗まで、実際にTask Commandを受ける同一`RunnerTaskIngress`を閉じたままにする
- [x] Checkpoint、Worktree、Journal、Remoteの安全な照合がすべて成功し、新Session／新Executionを確定した場合だけ同一Ingressを再開する
- [x] Remote観測の`UNCONFIRMED`を成功に変換せず、`REMOTE_OPERATION_UNCONFIRMED`の`WAITING`へ倒す
- [x] 現在のCheckpoint identityと異なる有効な終端Journal履歴を無視し、現在identityの`STARTED`／`UNKNOWN`だけを再実行候補または不一致判定に使う
- [x] 旧Executionのstale Result拒否と、既存のCancel／復旧fail-closed契約を維持する

## Coordinator変更要求（attempt-01）

- `taskIngress`を任意Optionにせず、すべての`RunnerReconnectReconciler`が既存の実Ingress照合Portを必須で受け取る。Port未接続のまま安全照合を開始できる契約を残さない。
- 公開する`receiptBlocked`／`taskReceiptAllowed`は独立した内部flagだけでなく、同じ実Ingressの閉鎖状態を返す。通常`WAITING`、Transport失敗、例外経路で受領可を示さない。
- Scope内の全fixtureを必須Portへ追随させ、`WAITING`／Transport失敗では閉鎖維持、安全な`RESUMED`だけが再開する回帰を追加する。attempt-01のRemote `UNCONFIRMED`拒否と旧Execution終端履歴選別は維持する。

## 対象外

- AI CLI Session内部状態の復元、Server側WAITING状態機械、Production Host bootstrap
- Git外部操作を実行する新しいAdapter、Remote API、認証情報、Network送信
- C0 Checkpoint schema、C1 Lease／停止時間、B-03 Cancel後整理の意味変更
- Repository全体Full Check、PR push、PR merge

## 受け入れ条件

- [x] Lease喪失で閉じた実`RunnerTaskIngress`は、照合開始前、照合中、各`WAITING`／例外経路で新しいExecution Commandを拒否する
- [x] 同じIngress instanceを使うIntegration Testで、Lease喪失、Checkpoint／停止、新Session、照合成功後にだけ新しいExecution Commandが実行経路へ到達する
- [x] Remote observerが`OBSERVED`を返した場合だけ照合成功とし、`UNCONFIRMED`では`REMOTE_OPERATION_UNCONFIRMED`、Execution未作成、Ingress閉鎖を返す
- [x] E1の有効な終端Journal履歴が残った状態でE2のCheckpointを照合しても`JOURNAL_MISMATCH`にならず、新しいExecutionとして再開できる
- [x] 現在Checkpoint identityの`STARTED`／`UNKNOWN`は従来どおり再実行候補となり、不正identity、破損履歴、stale Resultはfail-closedを維持する
- [x] 対象Unit／Integration、Runner／Spikes typecheck、対象Lint、`git diff --check`が成功する

## 検証

- [x] `tests/unit/awop-05-09-reconnect-reconcile.test.ts`
- [x] `tests/integration/awop-05-09-reconnect-reconcile.test.ts`
- [x] 同一`RunnerTaskIngress`のLease喪失→停止→新Session→照合→新Execution CommandのIntegration回帰
- [x] `UNCONFIRMED`否定系、E1終端履歴＋E2再接続、stale Result fenceの回帰
- [x] `npm run typecheck:runner`
- [x] `npm run typecheck:spikes`
- [x] 変更PathのESLintと`git diff --check`

## 実装メモ

Reconciler内部だけの受信可否flagを安全境界の正本にしない。既存`RunnerTaskIngress`へ、照合側が閉鎖状態を維持し、安全な成功時だけ再開できる最小Portを接続する。Remoteの未確認は観測済みと表示せず、安定した理由Codeで`WAITING`へ倒す。Journalは現在Checkpointのidentityを先に選別し、別Executionの有効な終端履歴を履歴として無視する一方、現在identityの非終端状態と破損は隠さない。

## Coordinator受入判定（2026-09-06）

- attempt-01／02のReport、Summary、実差分を確認し、変更が正式Write Scope内であることを確認した。attempt-01で残った任意Ingress Portと独立getterの不足はattempt-02で修正された。
- Reconcilerは実`RunnerTaskIngress`照合Portを必須で受け取り、Lease喪失後、照合開始、Transport失敗、各`WAITING`、Cancel整理で同じIngressを閉じ、安全な`RESUMED`または成功した`AVAILABLE`遷移だけで再開する。
- Remote `UNCONFIRMED`は`REMOTE_OPERATION_UNCONFIRMED`でExecution未作成となり、旧Executionの`SUCCEEDED`／`FAILED`／durable terminal `UNKNOWN`履歴は現在Checkpointの不一致にしない。現在identityの`STARTED`／`UNKNOWN`候補、破損／非終端identity不一致、stale Result拒否は維持される。
- Coordinator再検証でUnit 14件、Reconnect Integration 5件、Recovery fault 4件、同一Ingress Boundary Integration 13件、Runner／Spikes typecheck、対象ESLint、`git diff --check`がすべて成功した。Repository全体Full Checkと変更後PR CIは親Groupの最終Gateで確認する。
