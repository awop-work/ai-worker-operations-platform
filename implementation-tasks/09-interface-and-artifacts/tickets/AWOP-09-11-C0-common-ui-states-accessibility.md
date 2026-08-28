# AWOP-09-11-C0: 共通UI状態と基本Accessibility

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14
- 対応AC：AC-01〜AC-22の画面条件
- 親チケット：AWOP-09-11
- 依存：AWOP-09-03、AWOP-09-04、AWOP-09-05

## 目的

Loading、Empty、Error、disabled、WAITINGの共通表示とKeyboard、Label、Focus、Error関連付けを主要画面へ適用する。

## 対象

- [ ] 共通状態表示規則を適用する
- [ ] disabled理由と次操作を表示する
- [ ] Keyboard、Label、Focus、Error関連付けを確認する

## 受け入れ条件

- [ ] disabled理由が画面上で分かる
- [ ] 権限のない操作を一瞬でも表示しない
- [ ] 独自Design System Packageを追加しない

## 検証

- [ ] 主要状態Component Test
- [ ] Keyboard／Focus確認
