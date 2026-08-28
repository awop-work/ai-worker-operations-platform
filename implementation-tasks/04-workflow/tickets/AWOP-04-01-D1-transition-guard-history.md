# AWOP-04-01-D1: Task遷移Guardと履歴

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/03-request-contract.md` 5.1、`requirements/04-workflow.md` 7.1
- 対応AC：AC-02、AC-07、AC-08、AC-14
- 親チケット：AWOP-04-01
- 依存：AWOP-04-01-D0

## 目的

Task種別ごとの許可遷移とVersion／Execution GuardをControl Serverだけが適用する境界を実装する。

## 対象

- [ ] Task種別ごとの許可遷移表を実装する
- [ ] 期待Version、操作者、現在Executionを遷移前に検査する
- [ ] 状態と内部工程の変更履歴を保存する
- [ ] RunnerやWorkerからの直接状態更新を拒否する

## 対象外

- Human GateとCancelの判断規則
- WAITING解除条件のDomain処理

## 受け入れ条件

- [ ] 許可遷移だけをControl Serverが適用できる
- [ ] 古いVersionと旧Executionからの遷移を拒否する
- [ ] 二重更新で履歴を重複適用しない

## 検証

- [ ] 表駆動状態遷移Test
- [ ] stale Version、旧Execution、二重更新の否定Test
