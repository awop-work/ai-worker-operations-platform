# AWOP-04-02-D1: TimeoutとRetry policy

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/04-workflow.md` 7.2、7.8
- 対応AC：AC-02、AC-08
- 親チケット：AWOP-04-02
- 依存：AWOP-04-02-D0

## Write Scope

- `src/control-server/workflow/timeout-retry-policy.ts`（Timeout／Retry上限と失敗分類のServer-owned policy）
- `tests/unit/awop-04-02-D1-timeout-retry-policy.test.ts`
- `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-02-D1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

## 目的

TimeoutとRetry上限、Retry可能／再計画必要／安全停止の失敗分類を機械的なPolicyとして定義する。

## 対象

- [x] TimeoutとRetry上限を設定値として扱う
- [x] 失敗をRetry可能、再計画必要、安全停止へ分類する
- [x] Retry回数と新Execution作成条件を検査する

## 受け入れ条件

- [x] Retry上限超過後にExecutionを自動作成し続けない
- [x] 同じ失敗入力へ同じ分類を返す
- [x] 再計画必要な失敗を単純Retryへ落とさない

## 検証

- [x] Timeout、Retry上限、失敗分類の表駆動Test
