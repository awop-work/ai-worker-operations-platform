# AWOP-05-06-C2: 冪等受信とResult再送

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6
- 対応AC：AC-08、20.1共通安全確認
- 親チケット：AWOP-05-06
- 依存：AWOP-05-06-C0、AWOP-05-06-C1

## 目的

同じOperationの再送を副作用の再実行ではなく保存済みResultの返却へ変換し、異内容再送を拒否する。

## 対象

- [ ] 同じoperation IDと同じpayload hashを重複受信として判定する
- [ ] 完了済みOperationは保存済みResultを再送する
- [ ] 同じoperation IDでpayloadが異なる要求を実行前に拒否する
- [ ] 失効Execution、旧Session、旧復元世代を再送対象から除外する

## 対象外

- process crashとdisk errorの障害注入
- Git UNKNOWNの実状態照合

## 受け入れ条件

- [ ] 同一Operationの再受信で副作用を繰り返さない
- [ ] 異内容再送を状態変更前に拒否する
- [ ] staleなExecution、Session、復元世代のResultを返さない

## 検証

- [ ] payload正規化と重複判定のUnit Test
- [ ] Result再送のIntegration Test
