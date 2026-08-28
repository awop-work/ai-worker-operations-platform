# AWOP-06-04-C1: Task Group受領理由と失敗試験

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) 節9.2、9.3
- 対応AC：AC-06
- 親チケット：AWOP-06-04
- 依存：AWOP-06-04-C0

## 目的

予約済みGroupのdisabled理由と、競合・途中制約違反・同時Group受領時の全件失敗契約を固定する。

## 対象

- [ ] 別UserへGroupとAssigneeを含むdisabled理由を返す
- [ ] 子Task競合、途中制約違反、同時Group受領を試験する
- [ ] 同一Repositoryで一Taskにまとめられる場合を自動分割しないことを確認する

## 受け入れ条件

- [ ] 別Userが予約済み子Taskを受領できない
- [ ] 途中失敗で部分予約を残さない
- [ ] 不要なTask分割を自動生成しない

## 検証

- [ ] Group Eligibility Unit Test
- [ ] 否定系Integration Test
