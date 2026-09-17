# AWOP-04-12-D2: DONE条件欠落とWorkflow Evidence

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/04-workflow.md` 7.1〜7.9
- 対応AC：AC-08、AC-13、AC-14、AC-17
- 親チケット：AWOP-04-12
- 依存：AWOP-04-12-D0、AWOP-04-12-D1
- 所有Repository：`awop-control-plane`

## Write Scope

- `tests/integration/awop-04-12/`（D2専用。既存のWorkflow／DB並行HarnessとDONE判定のMock契約を再利用し、DONE条件欠落時のREVIEW／WAITINGとWorkflow Evidenceの追跡を検証する）

上記Directory内のD2専用Integration Testだけを変更する。製品Source、既存Workflow Contract、Task／Execution永続化、Schema／Migration、Runner本体、Git／Remote実操作、API、UI、Human Gate、Map／Baseline、D0／D1のTest、Ticket状態は変更しない。専用Test Frameworkは追加しない。

## 目的

DONE条件を一件ずつ欠落させてREVIEW／WAITINGに留まることを確認し、Workflow領域Evidenceとして結果を記録する。

## 対象

- [x] DONE条件を一件ずつ欠落させる
- [x] 結果をWorkflow Evidenceとして記録する
- [x] Test専用Frameworkを作らず既存Mockを再利用する

## 受け入れ条件

- [x] 条件欠落時にDONEへ進まない
- [x] 障害試験結果を対象Execution／Snapshotへ追跡できる
- [x] Release E2EをこのTicketへ取り込まない

## 検証

- [x] DONE条件否定Integration Test（3ケース、Pass 3、Skip 0）

## Coordinator Review（2026-09-17、Attempt 1）

`worker-host/worker-1/AWOP-04-12-D2/attempt-01/coordination-report.json`を確認して`_collect AWOP-04-12-D2`を実行した。変更は`tests/integration/awop-04-12/done-condition-fault-evidence.test.ts`だけで、D2のWrite Scope内に収まっている。Control-plane test typecheck／compiled build、対象ESLint、`git diff --check`は成功し、D2のUnit／Mockケースは成功したが、専用DBがWorker側で利用できずDBケースはSkipとなった。`partial` outcomeを記録し、専用DBによるEvidence永続化の確認を継続する。

## Coordinator Validation（2026-09-17、Attempt 1差分の専用DB検証）

Workerの最新D2ソースを反映したcompiled testを、専用PostgreSQLコンテナのループバック`awop_test`で実行した。既存の専用DB harnessが管理するfixtureを使い、検証後にcleanupする実行で、開発DataはResetしていない。D2 focused testは3件すべて成功、失敗0、Skip 0となり、8つのDONE条件欠落時のREVIEW／WAITING、DONE遷移拒否、Execution／Snapshotを含むWorkflow Evidence永続化を確認した。これは外部Prerequisite Blockerではなく、Workerの最終Reportを受けた後に受入する。

## Coordinator Retry（2026-09-17、Attempt 2）

Attempt 1のD2差分とCoordinatorの専用DB再検証を確認できる最終Reportを得るため、既存のD0／D1差分を保持したまま`none`／`control-plane`で再Dispatchする。WorkerにはD2のWrite Scope、局所検証、Coordinatorが実施したSkipなし3件のDB Evidenceを引き継ぎ、追加変更が不要なら担当範囲を完了として報告するよう依頼する。

## Coordinator Acceptance（2026-09-17、Attempt 2）

`worker-host/worker-1/AWOP-04-12-D2/attempt-02/coordination-report.json`を確認して`_collect AWOP-04-12-D2`を実行した。変更は`tests/integration/awop-04-12/done-condition-fault-evidence.test.ts`だけで、D2のWrite Scope内に収まっている。WorkerのControl-plane test typecheck／compiled build、対象ESLint、`git diff --check`は成功し、D2のUnit／Mockケースは2件成功した。Coordinatorの専用`awop_test`検証ではD2 focused test 3件がすべて成功、失敗0、Skip 0となり、DONE条件8件の欠落時REVIEW／WAITING、DONE遷移拒否、Execution／Snapshotを含むWorkflow Evidence永続化を確認した。D2の対象、受け入れ条件、Verification Evidenceを満たしたため、`_accept AWOP-04-12-D2`を実行する。
