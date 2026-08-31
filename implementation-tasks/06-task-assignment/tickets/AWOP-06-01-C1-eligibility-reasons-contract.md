# AWOP-06-01-C1: 受領不可理由とEligibility契約試験

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) 節9.1、9.3
- 対応AC：AC-03、AC-06、AC-07
- 親チケット：AWOP-06-01
- 依存：AWOP-06-01-C0

## 目的

Eligibility不成立を理由・解除者・解除手順付きで返し、IP-07A／IP-08A契約との結合を検証する。

## 対象

- [ ] 不足条件ごとの理由、次の操作者、解除条件を構造化する
- [ ] 判定入力Versionを結果へ記録する
- [ ] Assignee未設定、Role／Permission失効、枠不足、Binding不一致、stale Versionを試験する

## 受け入れ条件

- [ ] 不足条件ごとに理由、解除者、解除手順を返す
- [ ] IP-07AとIP-08Aの型を再定義せず利用する
- [ ] 同じ入力Versionの理由判定が決定的である

## 検証

- [ ] Project、Task、Runner Integration Test
- [ ] 否定系契約Test
