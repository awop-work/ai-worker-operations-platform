# AWOP-04-12-D0: stale・重複・逆順Workflow障害試験

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/03-request-contract.md` 5.1、`requirements/04-workflow.md` 7.1〜7.9
- 対応AC：AC-08、AC-13、AC-14、AC-17
- 親チケット：AWOP-04-12
- 依存：AWOP-04-01〜AWOP-04-11
- 所有Repository：`awop-control-plane`

## Write Scope

- `tests/integration/awop-04-12/`（D0専用。既存のWorkflow／DB並行HarnessとMock Runnerを再利用し、Command／Result／Eventのstale・重複・逆順、旧Execution／Version／復元世代、Timeout／Retry上限／Worker異常終了を検証する）

上記Directory内のD0専用Integration Testだけを変更する。製品Source、既存Workflow Contract、Task／Execution永続化、Schema／Migration、Runner本体、Git／Remote実操作、API、UI、Human Gate、Map／Baseline、D1／D2のTest、Ticket状態は変更しない。専用Test Frameworkは追加しない。

## Coordinator開始確認（2026-09-17）

AWOP-04-01〜AWOP-04-11の依存Ticketと、04-12親子のD0→D1→D2依存を確認した。既存Workflow／DB並行HarnessとMock Runnerを使うD0のIntegration Testだけを予約し、`awop-control-plane`のGroup Branch `coordination/awop-04-12-20260917`へ接続する。D0を`local-test-db`／`control-plane`でWorkerへDispatchし、D1以降はD0受入後に開始する。

## Coordinator Review（2026-09-17、Attempt 1）

`worker-host/worker-1/AWOP-04-12-D0/attempt-01/coordination-report.json`を確認して`_collect AWOP-04-12-D0`を実行した。`local-test-db`の安全な接続元がWorker起動前に利用できず、Codex実行と変更はなかった。これは再試行可能な実行条件であり、Ticketを`BLOCKED`には変更しない。D0は`IN_PROGRESS`のまま`none`／`control-plane`で実装・Mock検証を継続し、専用DBによる必須Integration EvidenceはCoordinator受入前に別途確認する。

## Coordinator Review（2026-09-17、Attempt 2）

`worker-host/worker-1/AWOP-04-12-D0/attempt-02/coordination-report.json`を確認して`_collect AWOP-04-12-D0`を実行した。追加された`tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts`はD0のWrite Scope内で、stale・重複・逆順、旧Execution／Version／復元世代、Timeout、Retry上限、Runner異常終了を既存HarnessとMock Runnerで検証する。対象ESLint、`npm run typecheck:control-plane-tests`、`npm run build:control-plane-tests`、`git diff --check`は成功したが、専用`awop_test`未設定のためfocused compiled D0 test 4件がSkipとなり、DB-backed Evidenceは未確認である。`partial` outcomeを記録し、Ticketは`IN_PROGRESS`のまま専用DBによる再検証を待つ。

## Coordinator Retry（2026-09-17、Attempt 3）

専用PostgreSQLコンテナがhealthyで、Worker状態がIDLEであることを確認した。`partial`の継続として、既存のD0差分を保持したまま`local-test-db`／`control-plane`でAWOP-04-12-D0を再Dispatchした。WezTermの稼働表示は取得できないが、Runtimeの状態とWorker割当は保持されているため、これをTicket Blockerとは扱わない。

## Coordinator Review（2026-09-17、Attempt 3）

`worker-host/worker-1/AWOP-04-12-D0/attempt-03/coordination-report.json`を確認して`_collect AWOP-04-12-D0`を実行した。Worker hostの実行環境で`local-test-db`の安全な接続元をCodex起動前に利用できず、Attempt 3は変更なしで`blocked`となった。これはWorker実行環境の再試行可能な制約であり、専用PostgreSQLコンテナの停止やTicketの`BLOCKED`遷移は行わない。D0は`IN_PROGRESS`のまま、既存差分を保持してCoordinatorの専用DB検証とWorkerによるテスト修正を継続する。

## Coordinator Validation（2026-09-17、専用`awop_test`）

Worker host外で、専用PostgreSQLコンテナの認証情報を出力・記録せず、ループバック上の専用`awop_test`へ接続して、コンパイル済みD0 Integration Test 4件を実行した。DB接続と認証は成立し、1件は成功した。残る3件は次のテスト側不整合で失敗した。

- 古いExecution／Version／復元世代のケースは、Version不一致を検証する前段でExecution不一致のエラーになった
- Event fixtureの`RUNNER_EVENT`が既存`execution_events_kind_check`制約に適合しなかった
- Retry上限の試行回数検証が、同値配列の内容ではなく参照同一性を比較していた

これは外部Prerequisite Blockerではなく、D0専用Testの修正対象である。専用DBでSkipなしの4件全通過を確認するまで、D0は`IN_PROGRESS`とし、受入Evidenceには算入しない。

## Coordinator Retry（2026-09-17、Attempt 4）

Attempt 3の実行結果とCoordinator Validationで確認した3件の失敗を引き継ぎ、既存のD0差分を保持したまま`none`／`control-plane`で再Dispatchした。Workerには、Execution／Version／復元世代の検証順序、既存Event kind制約に適合するfixture、Retry上限の内容比較を修正し、専用DB検証前提のSkipなし4件を再実行可能な状態にするよう依頼した。

## Coordinator Review（2026-09-17、Attempt 4）

`worker-host/worker-1/AWOP-04-12-D0/attempt-04/coordination-report.json`を確認して`_collect AWOP-04-12-D0`を実行した。WorkerはD0専用Test内のExecution／Version／復元世代fixture、Event kind、Retry試行回数比較を修正し、変更はWrite Scope内の`tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts`に限定されている。分離TypeScript compile、対象ESLint、`git diff --check`は成功したが、専用`awop_test`がWorker側で利用できずfocused compiled D0 test 4件はSkipとなった。`partial` outcomeを記録し、Repository全体の既存AWOP-04-11 unit-test差分による検証失敗はD0の変更範囲外として切り分ける。専用DBでSkipなしの4件全通過を確認するまで、D0は`IN_PROGRESS`とする。

## Coordinator Validation（2026-09-17、Attempt 4差分の専用DB再検証）

Workerの最新D0ソースを反映したcompiled testを、専用PostgreSQLコンテナのループバック`awop_test`で実行した。専用schemaを作成してMigrationを適用し、検証後にschemaを削除する実行で、開発DataはResetしていない。D0 focused testは4件すべて成功、失敗0、Skip 0となった。`git diff --check`は仕様RepositoryとRuntime Repositoryの双方で成功した。Repository全体の`build:control-plane-tests`は既存AWOP-04-11 unit-test差分のTypeScriptエラーで完了しないが、D0のWrite Scope外であり、D0専用のcompile・Lint・DB Evidenceとは切り分け済みである。

## Coordinator Retry（2026-09-17、Attempt 5）

Attempt 4のWorker成果とCoordinatorの専用DB再検証を確認できる最終Reportを得るため、既存のD0差分を保持したまま`none`／`control-plane`で再Dispatchした。WorkerにはD0専用Testの変更範囲、局所検証、Coordinatorが実施したSkipなし4件のDB Evidenceを引き継ぎ、追加変更が不要なら担当範囲を完了として報告するよう依頼した。

## Coordinator Acceptance（2026-09-17、Attempt 5）

`worker-host/worker-1/AWOP-04-12-D0/attempt-05/coordination-report.json`を確認して`_collect AWOP-04-12-D0`を実行した。変更は`tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts`だけで、D0のWrite Scope内に収まっている。WorkerのFocused ESLint、Control-plane test typecheck／build、`git diff --check`は成功し、Coordinatorの専用`awop_test`検証でも4件すべて成功、失敗0、Skip 0を確認した。D0の対象、受け入れ条件、Workflow／DB並行TestのEvidenceを満たしたため、`_accept AWOP-04-12-D0`を実行する。なお、Repository全体Buildで確認された既存AWOP-04-11 unit-test差分のTypeScriptエラーはD0の変更範囲外であり、D0受入の不備とは扱わない。

## 目的

Command、Result、Eventの重複・逆順と旧Execution／Version／復元世代を結合環境で再現する。

## 対象

- [x] Command／Result／Eventの重複と逆順を再現する
- [x] 旧Execution、古いVersion、古い復元世代を再現する
- [x] Timeout、Retry上限、Worker異常終了を再現する

## 受け入れ条件

- [x] stale／重複入力で状態を二重更新しない
- [x] Retry上限後にExecutionを作り続けない
- [x] 既存Harnessを再利用する

## 検証

- [x] Workflow／DB並行Test（専用`awop_test`、4件Pass、Skip 0）
