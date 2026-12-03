# AWOP-05-05-C1: Heartbeat・Lease更新

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.3、8.4、8.6
- 対応AC：AC-08、AC-21
- 親チケット：AWOP-05-05
- 依存：AWOP-05-05-C0

## Write Scope

- `src/local-runner/transport-session.ts`のHeartbeat／Lease接続部分だけ
- `src/local-runner/heartbeat-lease.ts`（新規作成する場合）
- `tests/unit/awop-05-05-heartbeat-lease.test.ts`
- `tests/integration/awop-05-05-heartbeat-lease.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-05-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Transport／SessionのC0契約、Credential／Keychain、Control Server、Schema／Migration、`src/local-runner/main.ts`、重いExecution枠／Queue、`package.json`、tsconfig、Ticket statusは変更しない。既存C0のVersioned EnvelopeとSession境界を再利用し、独自のWire形式や汎用Schedulerを追加しない。

## Coordinator開始ゲート（2026-09-02）

- AWOP-05-05-C0は正式`DONE`で、認証済みRunner Session、stale Session拒否、Heartbeat message kindの共有境界を利用できる。
- C1はC0のSession上にHeartbeat／Leaseの時間制御を接続する。C2の重いExecution枠／Queueは依存せず、変更Scopeにも含めない。
- 検証は注入Clock、合成Channel、既存のCredential／Session契約を使い、実HTTPS／WSS、実Keychain、外部Service、署名／notarization、staging／外部Credentialを要求しない。

## 目的

C0のRunner Session上でHeartbeatと実行中Lease更新を重いExecutionから独立して送信し、Executionがblockしても接続生存情報を維持する。

## 対象

- [x] 10秒間隔のHeartbeat送信を実装する
- [x] 実行中ExecutionのLease更新を実装する
- [x] HeartbeatとLease更新を重いExecution処理から分離する
- [x] Session更新・再接続時に旧interval処理を停止する
- [x] clock境界と遅延送信を安全に扱う
- [x] 接続、再接続、Heartbeat、Lease更新のIntegration Testを追加する

## 対象外

- Server側の30秒OFFLINE判定
- 重いExecution同時実行数、Secret Scanner Queue
- Secret検査、Artifact送信

## 受け入れ条件

- [x] Heartbeatが重いExecutionのblock中も指定間隔で送信される
- [x] Lease更新が現在のRunner SessionとExecutionへだけ適用される
- [x] 再接続後に旧SessionのHeartbeat／Lease更新が残らない
- [x] Credential失効またはProject権限喪失後に更新を継続しない

## 検証

- [x] Unit Test：interval、Session切替、clock境界
- [x] Integration Test：Heartbeat、Lease、再接続
- [x] stale Session、遅延更新の否定Test

## Coordinator Review

2026-09-02、Attempt-01のReport、Summary、実差分、Acceptance Criteria、局所Validationを確認した。C0のSession境界を再利用したHeartbeat／Lease送信、Session切替時の旧Lease停止、Credential／Project再認可、遅延Timerの安全な再スケジュールを確認した。Coordinator再実行でもUnit 5件、Integration 3件、Runner／spikes typecheck、対象Lint、Runner compiled build、`git diff --check`が成功した。実HTTPS／WSS、実Keychain、外部Credential、重いExecution枠／Queueは対象外として変更されていない。

## 実装メモ

HeartbeatとLeaseは軽量経路として扱い、AI CLI等の重いExecution Event Loopへ依存させない。C2がExecution枠とQueueを追加する。
