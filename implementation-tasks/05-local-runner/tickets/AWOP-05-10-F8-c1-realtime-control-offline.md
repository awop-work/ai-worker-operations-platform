# AWOP-05-10-F8: C1実時間Control Plane OFFLINE測定Harness

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（C1追補）
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.2、8.4、8.6、[13 決定事項](../../../requirements/13-decisions.md) B-08
- 対応AC：AC-08、20.1共通安全確認
- 親チケット：AWOP-05-10
- 対象Ticket：AWOP-05-10-C1
- 依存：AWOP-05-05、AWOP-05-10-F1
- Group：AWOP-05-10-fixture
- Integration target：Control Plane Repositoryの`main`
- Group Branch：`coordination/awop-05-10-fixture`
- Base commit：`a490341eedaa9d830b1fb4d255adaf065cdcf1dd`

## 目的

F1のin-process Control Server Fixtureを再利用し、Fake Clockで時間を進めず、macOSの実時計でLogin後の`PAUSED`、Ownerの明示操作後の`AVAILABLE`、Heartbeat停止から30秒後の`OFFLINE`／Task `WAITING`を測定する。Control Plane所有のB-08判定材料を安全な相対時間と固定状態だけで生成する。

## Write Scope

- `tests/fixtures/awop-05-10-c1-realtime-control/`（新規）
- `tests/integration/awop-05-10-c1-realtime-control-offline.test.ts`（attempt-01で作成した移動元。follow-upで削除）
- `tests/integration/awop-05-10-c1-realtime-control/offline.test.ts`（既存Control Plane test targetに含める移動先）
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-10-F8/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存F1 Fixture／Test／文書、Production Server、HTTP／WebSocket、Database、Package、Lockfile、正式Ticket、領域README、`EXECUTION_ORDER.md`は変更しない。追加Pathが必要な場合は実装を広げず、理由をpartial ReportでCoordinatorへ返す。

## 対象

- [x] F1 Fixtureへ実時計を注入する新規test-only wrapperを用意し、既存F1 Sourceを変更せず単一の実時間Attemptを実行する
- [x] Login直後が`PAUSED`でTask受領不可、Ownerの明示操作後だけ`AVAILABLE`となることを確認する
- [x] Heartbeat停止から30秒未満ではONLINEを維持し、30秒境界以後に`OFFLINE`、Task `WAITING`、Claim／Change Reservation維持となる経過を測定する
- [x] 測定開始からの相対ms、状態、固定Reason Code、許容差だけをEvidenceへ含める
- [x] Attemptごとに状態を隔離し、cleanup後のRunner／Session／Task／Lease／Execution／外部作用が0であることを確認する

## 対象外

- Runner側Heartbeat送信、Lease失効、process停止、Production HTTP／WebSocket、外部Service、Database
- B-08値そのものの変更、Production Runnerの有効化
- Backup復元とRestore世代失効（AWOP-10-04-C0／C1が所有）

## 受け入れ条件

- [x] System clockを使う単一AttemptでLogin／Availabilityと30秒OFFLINE境界の実測Evidenceを取得でき、Manual Clockの値を実測として扱わない
- [x] 30秒未満の早期OFFLINE、30秒境界後の未遷移、cleanup未確認では`PASS`を返さない
- [x] 実測の許容差は観測・scheduler jitterの範囲だけを明示し、30秒初期値を暗黙に変更しない
- [x] 外部Network、Database、Credential、実Repositoryを使用せず、Evidenceに秘密値・ローカル絶対Path・Raw Logを含めない
- [x] 対象Typecheck、専用Integration Test、否定系、`git diff --check`が成功する
- [x] 専用Integration Testが既存`tsconfig.control-plane-tests.json`とGroup test runnerの対象に含まれ、臨時compiler設定だけに依存しない

## 検証

- [x] Control Plane対象Typecheck
- [x] 実時間OFFLINE Integration Test
- [x] 早期判定、境界未成立、cleanup失敗の否定系
- [x] Evidenceの秘密値・ローカル絶対Path非含有
- [x] `git diff --check`と変更PathのScope確認

## 実装メモ

F1 Fixtureが公開する状態遷移とEvidence projectionを再利用する。実時間待機は専用Integration Test一回に集約し、Production transportを追加しない。Runner側のHeartbeat／Lease／停止実測はF7、集約したB-08判定とRunbook転記はC1が所有する。

## Coordinator受入記録（2026-09-11）

attempt-01でSystem Clockによる30,010msのOFFLINE実測、fail-closed否定系、安全なEvidence、cleanupを確認した。Reviewで専用Testが既存Group test targetに含まれない配置を検出したためattempt-02へ戻し、既存設定を変更せず`tests/integration/awop-05-10-c1-realtime-control/offline.test.ts`へ移設した。

Coordinatorはattempt-02のReportとControl Plane Worktreeの実差分を確認し、変更がF8 Fixtureと移設先Integration Testだけであること、移設元が残っていないことを確認した。`npm run typecheck:control-plane-tests`、通常の`build:control-plane-tests:compiled`、生成先の専用Integration Test、`git diff --check`を再実行し、System Clock Attemptで30,004msのOFFLINE遷移と全検証成功を確認した。全体`npm test`の別件Prisma executable不在は本Ticketの変更境界外であり、F8 Test自体は通常Group targetで成功しているため受入する。
