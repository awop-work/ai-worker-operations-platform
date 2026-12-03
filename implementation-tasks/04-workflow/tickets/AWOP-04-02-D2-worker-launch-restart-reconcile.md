# AWOP-04-02-D2: Worker起動GateとController再起動照合

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.2、7.8、`requirements/10-deployment-and-quality.md` 18.3
- 対応AC：AC-02、AC-08、AC-17
- 親チケット：AWOP-04-02
- 依存：AWOP-04-02-D0、AWOP-04-02-D1

## Write Scope

- `src/control-server/workflow/worker-launch-gate.ts`（Worker起動前条件、追加Task提案、Lease呼出しのServer-owned gate）
- `src/control-server/workflow/controller-restart-reconciliation.ts`（再起動後の照合Fenceと未完了Executionの照合対象化）
- `tests/unit/awop-04-02-D2-worker-launch-restart-reconcile.test.ts`
- `tests/integration/awop-04-02-D2-worker-launch-restart-reconcile.test.ts`
- `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-02-D2/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

## 目的

Worker起動前条件と追加Task提案をRun Controllerで検査し、Controller再起動後は照合完了まで外部書込みを止める。

## 対象

- [x] Worker種別ごとの起動前条件を検査する
- [x] Lease取得・解放を領域06の契約経由で呼び出す
- [x] Worker追加Task提案を検査し、Workerからの直接起動を拒否する
- [x] Controller再起動後に未完了Executionを照合対象へ送る

## 受け入れ条件

- [x] Workerが別Workerを直接起動できない
- [x] Controller再起動後に照合前の外部書込みを開始しない
- [x] 起動Gate不成立時にWorker processを作らない

## 検証

- [x] Worker起動Gate Integration Test
- [x] Controller再起動障害Test
