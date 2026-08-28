# AWOP-04-02-D0: Active ControllerとExecution管理

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.2、7.8、`requirements/10-deployment-and-quality.md` 18.3
- 対応AC：AC-02、AC-08、AC-17
- 親チケット：AWOP-04-02
- 依存：AWOP-04-01、AWOP-01-03

## 目的

Active Controllerを一台に限定し、Taskと現在Executionの対応・失効時刻を機械的に管理する。

## 対象

- [ ] Active Controllerを一台に限定する起動条件を実装する
- [ ] TaskとExecution、現在Execution、失効時刻を管理する
- [ ] 失効ExecutionのResultを状態反映対象から除外する

## 対象外

- Timeout／Retry分類
- Worker起動と再起動照合

## 受け入れ条件

- [ ] 二重Controllerが同じTaskを進行させない
- [ ] 失効Execution ResultをTask状態へ適用しない
- [ ] 同じ入力から同じExecution有効性判定を返す

## 検証

- [ ] ControllerとDBのIntegration Test
- [ ] 二重Controller、旧Executionの否定Test
