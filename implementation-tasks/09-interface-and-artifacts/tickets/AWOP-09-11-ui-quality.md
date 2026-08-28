# AWOP-09-11: UI状態、基本Accessibility、Error試験

- 状態：TODO
- 優先度：P0
- 見積もり：10人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14
- 対応AC：AC-01〜AC-22の画面条件
- 依存：AWOP-09-03、AWOP-09-04、AWOP-09-05

## 目的

主要画面で、処理中、空、失敗、操作不能、待機の違いを利用者が判断できるようにする。

## 対象

- [ ] Loading、Empty、Error、disabled、WAITINGの共通表示規則を適用する
- [ ] Keyboard操作、Label、Focus、Error関連付けを確認する
- [ ] 小さい画面で重要操作と解除手順を読めるようにする

## 対象外

- 独自Design System Package
- Animationや高度なTheme機能

## 受け入れ条件

- [ ] disabled理由と次の操作が画面上で分かる
- [ ] Error後に再試行または対象画面へ移動できる
- [ ] 権限のない操作を一瞬でも表示しない

## 検証

- [ ] 主要状態のComponent Test
- [ ] KeyboardとFocusの手動確認
- [ ] Role別E2EのUI部分

## 実装メモ

既存のHTML要素と最小限の共通Componentを使い、独自UI Frameworkを作らない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-11-C0](./AWOP-09-11-C0-common-ui-states-accessibility.md) | 5 | 親の先行依存 | TODO |
| [AWOP-09-11-C1](./AWOP-09-11-C1-error-role-responsive-tests.md) | 5 | C0 | TODO |

合計10人日。C0→C1の順で進め、独自UI Frameworkを作らない。
