# AWOP-09-03-C0: Project一覧・Task Board・Detail表示

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.2
- 対応AC：AC-03、AC-04、AC-07、AC-08、AC-14、AC-18
- 親チケット：AWOP-09-03
- 依存：AWOP-09-01、AWOP-03〜AWOP-08のRead Model

## 目的

Project一覧、Task Board、Task Detailを既存Read Modelから表示し、画面内でWorkflow規則を再実装しない。

## 対象

- [ ] Project一覧を実装する
- [ ] Task Board／Task Detailを実装する
- [ ] 表示状態、内部工程、Task Group、依存、Queue順、競合を表示する

## 受け入れ条件

- [ ] 他ProjectのTaskを表示しない
- [ ] Read Modelの状態を画面側で再計算しない
- [ ] Taskの主要な進行情報を一画面から追跡できる

## 検証

- [ ] Task状態別Component Test
