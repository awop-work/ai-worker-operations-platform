# AWOP-04-01-D0: Task表示状態と内部工程Contract

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/03-request-contract.md` 5.1、`requirements/04-workflow.md` 7.1
- 対応AC：AC-02、AC-07、AC-08、AC-14
- 親チケット：AWOP-04-01
- 依存：AWOP-01-02、AWOP-01-03、AWOP-01-04、AWOP-01-05、AWOP-03-05

## 目的

利用者向けTask状態と内部工程を別Contractとして定義し、状態機械の入力を固定する。

## 対象

- [ ] READY、IN_PROGRESS、WAITING、REVIEW、CANCELING、DONE、CANCELEDを定義する
- [ ] SUPERVISING、EXPLORING、IMPLEMENTING、VERIFYING、REVIEWING、INTEGRATINGを定義する
- [ ] 表示状態と内部工程を別Fieldとして保存できるSchemaを定義する

## 対象外

- 状態遷移の適用
- WAITING理由とDONE条件

## 受け入れ条件

- [ ] 内部工程を利用者向け状態として扱わない
- [ ] 表示状態と内部工程を独立して履歴化できる
- [ ] 未定義の状態・工程を保存できない

## 検証

- [ ] Schemaと状態定義のUnit Test
