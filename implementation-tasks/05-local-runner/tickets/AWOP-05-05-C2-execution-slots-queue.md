# AWOP-05-05-C2: 重いExecution枠・軽量Queue分離

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.3、8.4、8.6
- 対応AC：AC-08、AC-21
- 親チケット：AWOP-05-05
- 依存：AWOP-05-05-C0、AWOP-05-05-C1

## 目的

Runnerごとの重いExecutionを1件へ制限し、Heartbeat、Artifact転送、Secret Scannerを重いExecution枠を消費しない軽量処理として分離する。

## 対象

- [ ] Runnerごとの重いExecution枠を1件に制限する
- [ ] 二重起動要求を開始前に拒否または待機扱いにする
- [ ] Heartbeatを軽量枠として分離する
- [ ] Artifact転送とSecret Scannerを軽量処理として扱う枠を定義する
- [ ] Secret Scanner Queue並列数を1〜4件で設定可能にし初期値2件とする
- [ ] Credential失効・Project権限喪失時に新規軽量処理も継続しない

## 対象外

- Secret検査・伏字・隔離の実処理
- Artifact送信内容の実処理
- Worker種別ごとの将来の上限設定画面

## 受け入れ条件

- [ ] 一つのRunnerで重いExecutionを同時に二件開始しない
- [ ] Heartbeatと軽量処理が重いExecution枠を消費しない
- [ ] Secret Scanner Queue並列数が1〜4件に制約され初期値2件になる
- [ ] 失効後に新しいExecutionや軽量処理を開始しない

## 検証

- [ ] Unit Test：Execution枠、Queue並列数、初期値
- [ ] Integration Test：重いExecution中のHeartbeat／軽量処理
- [ ] 重いExecution二重起動、範囲外Queue値、失効後開始の否定Test

## 実装メモ

重いExecutionと軽量処理の二分類に限定し、将来用の汎用Schedulerや優先度Queueを追加しない。
