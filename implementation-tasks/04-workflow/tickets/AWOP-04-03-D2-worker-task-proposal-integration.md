# AWOP-04-03-D2: Worker追加Task Proposal Integration

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/04-workflow.md` 7.3、7.8
- 対応AC：AC-16、AC-19
- 親チケット：AWOP-04-03
- 依存：AWOP-04-03-D0、AWOP-04-03-D1、AWOP-04-02

## Write Scope

- `src/control-server/request/supervisor/supervisor-routing.ts`
- `src/control-server/request/supervisor/worker-task-proposal/`（新規）
- `src/control-server/run-controller/worker-launch/`（既存D2の起動Gate呼出し接続だけ）
- `tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts`（新規）
- `tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts`（新規）

実装時はこのRepository相対Pathの範囲だけを変更する。D0／D1のProposal Schema・Routing ValidationとAWOP-04-02のWorker起動Gateの契約を再実装せず、Task ProposalからRun Controllerへの接続だけを追加する。

## 目的

Workerからの追加要求を直接Worker起動ではなくTask ProposalとしてRun Controllerへ渡し、重複・stale提案を拒否する。

## 対象

- [x] Worker追加要求をTask Proposalへ変換する
- [x] Run Controllerの起動Gateへ渡す
- [x] 重複Proposalと古いVersionを拒否する
- [x] 拒否理由を構造化して返す

## 受け入れ条件

- [x] 追加Workerを直接起動しない
- [x] 重複提案を重複Taskへ変換しない
- [x] stale Proposalを現在Taskへ適用しない

## 検証

- [x] 重複／stale Proposal Integration Test
