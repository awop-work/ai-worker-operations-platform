# AWOP-05-10-F7: C1実時間Runner Lifecycle測定Harness

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（C1追補）
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.2、8.4、8.7、[13 決定事項](../../../requirements/13-decisions.md) B-08
- 対応AC：AC-08、20.1共通安全確認
- 親チケット：AWOP-05-10
- 対象Ticket：AWOP-05-10-C1
- 依存：AWOP-05-05、AWOP-05-08、AWOP-05-09、AWOP-05-10-F4-R1、AWOP-05-10-F6
- Group：AWOP-05-10-fixture
- Integration target：Runner Repositoryの`main`
- Group Branch：`coordination/awop-05-10-fixture`
- Base commit：`e8faf23710acacf6e4c8a3a81febcc97529bddd6`

## 目的

F6の隔離Runtime Adapterと署名・notarization済みRunner配布物を再利用し、Fake Clockで時間を進めず、macOSの実時計でHeartbeat、Lease更新不能、停止開始、制御された異常終了後のcleanupを測定する。B-08の初期値を維持または変更する判断材料を、安全な相対時間と固定Reason Codeだけで生成する。

## Write Scope

- `tests/fixtures/awop-05-10-c1-realtime-runner/`（新規）
- `tests/integration/awop-05-10-c1-realtime-runner.test.ts`（新規）
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-10-F7/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存のF2／F6 Fixture、`docs/dev/runner-distribution-evidence.md`、製品Transport、Production bootstrap、Package、Lockfile、配布Script、署名済みArtifact、正式Ticket、領域README、`EXECUTION_ORDER.md`は変更しない。追加Pathが必要な場合は実装を広げず、理由をpartial ReportでCoordinatorへ返す。

## 対象

- [x] callerが指定した署名済み配布物の既存entrypointをF6と同じ明示的test-only境界から読み込み、実時計による測定Attemptを一つだけ実行する
- [x] Heartbeat 10秒間隔とLease更新不能から停止開始まで60秒の経過を、測定開始からの相対ms、状態、固定Reason Codeとして記録する
- [x] 停止開始後のCheckpoint／正常停止または制御された異常終了を駆動し、30秒以内の停止猶予、残存process、socket、attempt stateを確認する
- [x] 同じRunner identityの再接続でSession／Executionが更新され、再接続直後は`PAUSED`、明示操作後だけ`AVAILABLE`となることを確認する
- [x] 実測値に許容差と測定条件を付け、秘密値、環境値、Raw Log、Command全文、ローカル絶対PathをEvidenceへ含めない

## 対象外

- Control Planeの30秒OFFLINE判定、Production HTTP／WebSocket、外部Service、実Credential、Git helper／store、SSH agent
- B-08値そのものの変更、Production Runnerの有効化、署名・notarizationの再実行
- Backup復元とRestore世代失効（AWOP-10-04-C0／C1が所有）

## 受け入れ条件

- [x] System clockを使う単一AttemptでHeartbeat、Lease失効、停止猶予、再接続の実測Evidenceを取得でき、Fake Clockの値を実測として扱わない
- [x] 配布物entrypointの読込失敗、時間境界不成立、cleanup未確認では`PASS`を返さず、安全な失敗Reasonを返す
- [x] 実測の許容差は観測・scheduler jitterの範囲だけを明示し、要件の10秒／60秒／30秒を暗黙に変更しない
- [x] 外部Network、Database、実Repository、実Credentialを使用せず、終了後の残存process／socket／attempt stateが0である
- [x] 対象Typecheck、専用Integration Test、否定系、`git diff --check`が成功する

## 検証

- [x] Runner対象Typecheck
- [x] 実時間Runner Lifecycle Integration Test
- [x] 配布物未指定／不正、時間境界不成立、cleanup失敗の否定系
- [x] Evidenceの秘密値・ローカル絶対Path非含有
- [x] `git diff --check`と変更PathのScope確認

## 実装メモ

既存`RunnerHeartbeatLease`のsystem clock、F6のdistribution loader、既存の停止・再接続契約を再利用する。固定時間を待つTestは本Ticketの専用Integration Test一回に集約し、Unit Testごとに実時間待機を重複させない。実測結果のB-08判定とRunbook転記はC1が所有する。

## Coordinator受入記録（2026-09-11）

attempt-01のReportとRunner Worktreeの実差分を確認し、変更が新規F7 Fixture／Integration Testだけであることを確認した。Workerの局所ValidationはRunner Typecheck、Test Typecheck、専用Test 4/4、`git diff --check`が成功している。

CoordinatorはF4-R1で受入済みの署名・notarization済みRunner Bundleを指定してSystem Clock Attemptを再実行した。Heartbeat観測間隔は9,999〜10,002ms、Lease更新不能から停止開始までは60,008ms、停止は22msで30秒猶予内、同じRunner identityでSession／Execution更新、再接続後`PAUSED`から明示操作後`AVAILABLE`、cleanup後のprocess／socket／attempt stateは0だった。外部接続、Credential、実Repositoryは使用せず、Evidenceに秘密値・ローカル絶対Pathを含めていない。Coordinator側でもRunner Typecheck、Test Typecheck、`git diff --check`が成功したため受入する。
