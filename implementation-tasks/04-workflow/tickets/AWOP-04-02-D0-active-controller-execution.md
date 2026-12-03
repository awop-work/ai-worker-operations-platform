# AWOP-04-02-D0: Active ControllerとExecution管理

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.2、7.8、`requirements/10-deployment-and-quality.md` 18.3
- 対応AC：AC-02、AC-08、AC-17
- 親チケット：AWOP-04-02
- 依存：AWOP-04-01、AWOP-01-03

## Write Scope

- `src/control-server/workflow/active-controller.ts`（Control Serverの単一Active Controller取得・解放境界）
- `src/control-server/workflow/execution-management.ts`（Task／現在Execution／有効期限の判定とServer-owned管理）
- `src/control-server/persistence/command-outbox/command-result-authorization.ts`（失効Execution Resultを適用しない最小接続だけ）
- `tests/unit/awop-04-02-D0-active-controller-execution.test.ts`
- `tests/integration/awop-04-02-D0-active-controller-execution.test.ts`
- `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-02-D0/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

既存のTask状態Contract／Repository、Claim／Lease／Execution Schema、Result Authorization、Restore Generationを読み取り・利用する。Timeout／Retry分類、Worker起動／再起動照合、Claim／Lease作成、Runner process、Command送信、API、UI、既存Migration、他Repository、既存Summary、親Ticket、`EXECUTION_ORDER.md`、領域README、`main`は変更しない。既存Schemaで有効期限を表現できない場合は、実装を広げず必要なSchema／Migration Pathと理由を`partial` ReportでCoordinatorへ返す。

## Group実行Context（2026-09-13）

- Canonical Group：`AWOP-04-02`
- Execution Repository：`awop-control-plane`
- Integration target：`main`（開始Base `f4c4788264a7fe7afaf460d7b382eca1c6042499`）
- Group Branch：`coordination/awop-03-06-03-07-04-02`
- Branch owner：Coordinator
- 並行境界：04-02-D0の単一ControllerとExecution有効性だけを予約し、04-02-D1／D2、03-06／03-07、Claim／Lease作成本体へ書き込まない

## 目的

Active Controllerを一台に限定し、Taskと現在Executionの対応・失効時刻を機械的に管理する。

## 対象

- [x] Active Controllerを一台に限定する起動条件を実装する
- [x] TaskとExecution、現在Execution、失効時刻を管理する
- [x] 失効ExecutionのResultを状態反映対象から除外する

## 対象外

- Timeout／Retry分類
- Worker起動と再起動照合

## 受け入れ条件

- [x] 二重Controllerが同じTaskを進行させない
- [x] 失効Execution ResultをTask状態へ適用しない
- [x] 同じ入力から同じExecution有効性判定を返す

## 検証

- [x] ControllerとDBのIntegration Test
- [x] 二重Controller、旧Executionの否定Test
