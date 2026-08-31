# AWOP-06-01-C0: Eligibility入力と純粋Predicate

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) 節9.1、9.3
- 対応AC：AC-03、AC-06、AC-07
- 親チケット：AWOP-06-01
- 依存：AWOP-07-03、AWOP-08-03、IP-02のProject／Role／Permission、IP-05のRunner状態

## 目的

UserとRunnerの受領可否をVersion固定入力から副作用なしで判定するPredicateを実装する。

## 対象

- [ ] Membership、Role／Permission、Taskの明示Assigneeを入力へ固定する
- [ ] Task／Task Group依存、Conflict Decision、File Map、FIFOを入力へ固定する
- [ ] Runner Owner、AVAILABLE、Repository Binding、Adapter、実行制限、空き枠を入力へ固定する
- [ ] Userと実行Runnerを一つの判定で選ぶ

## 受け入れ条件

- [ ] Client指定IDだけを根拠にしない
- [ ] stale Conflict、Map、Runner Sessionを受領可にしない
- [ ] 同じ入力Versionへ同じ判定を返す

## 検証

- [ ] predicate表駆動Unit Test
