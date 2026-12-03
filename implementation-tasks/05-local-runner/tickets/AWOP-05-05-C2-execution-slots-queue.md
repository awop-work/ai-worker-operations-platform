# AWOP-05-05-C2: 重いExecution枠・軽量Queue分離

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.3、8.4、8.6
- 対応AC：AC-08、AC-21
- 親チケット：AWOP-05-05
- 依存：AWOP-05-05-C0、AWOP-05-05-C1

## Write Scope

- `src/local-runner/execution-slots-queue.ts`（新規作成する場合）
- `tests/unit/awop-05-05-execution-slots-queue.test.ts`
- `tests/integration/awop-05-05-execution-slots-queue.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-05-C2/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/local-runner/main.ts`、`src/local-runner/transport-session.ts`、`src/local-runner/heartbeat-lease.ts`、Credential／Keychain、Control Server、Schema／Migration、`package.json`、tsconfig、Ticket statusは変更しない。C2はC0／C1のSession／Heartbeat契約を再利用し、重いExecution枠と軽量処理Queueの小さな境界だけを実装する。汎用Scheduler、優先度制御、Secret検査、Artifact送信処理は追加しない。

## Coordinator開始ゲート（2026-09-02）

- AWOP-05-05-C0とAWOP-05-05-C1は正式`DONE`で、認証済みSessionとHeartbeat／Leaseの軽量経路を利用できる。
- C2はRunnerごとの重いExecutionを1件に制限し、Heartbeat／Artifact／Secret Scannerを重い枠から分離する。Queue並列数は1〜4、初期値2に固定する。
- 検証は注入された実行関数、合成軽量処理、Credential／Project権限Gateだけを使い、実HTTPS／WSS、実Keychain、外部Service／Credential、DB変更を要求しない。

## 目的

Runnerごとの重いExecutionを1件へ制限し、Heartbeat、Artifact転送、Secret Scannerを重いExecution枠を消費しない軽量処理として分離する。

## 対象

- [x] Runnerごとの重いExecution枠を1件に制限する
- [x] 二重起動要求を開始前に拒否または待機扱いにする
- [x] Heartbeatを軽量枠として分離する
- [x] Artifact転送とSecret Scannerを軽量処理として扱う枠を定義する
- [x] Secret Scanner Queue並列数を1〜4件で設定可能にし初期値2件とする
- [x] Credential失効・Project権限喪失時に新規軽量処理も継続しない

## 対象外

- Secret検査・伏字・隔離の実処理
- Artifact送信内容の実処理
- Worker種別ごとの将来の上限設定画面

## 受け入れ条件

- [x] 一つのRunnerで重いExecutionを同時に二件開始しない
- [x] Heartbeatと軽量処理が重いExecution枠を消費しない
- [x] Secret Scanner Queue並列数が1〜4件に制約され初期値2件になる
- [x] 失効後に新しいExecutionや軽量処理を開始しない

## 検証

- [x] Unit Test：Execution枠、Queue並列数、初期値
- [x] Integration Test：重いExecution中のHeartbeat／軽量処理
- [x] 重いExecution二重起動、範囲外Queue値、失効後開始の否定Test

## 実装メモ

重いExecutionと軽量処理の二分類に限定し、将来用の汎用Schedulerや優先度Queueを追加しない。
