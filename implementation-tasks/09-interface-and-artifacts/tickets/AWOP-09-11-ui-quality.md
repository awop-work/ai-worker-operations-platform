# AWOP-09-11: UI状態、基本Accessibility、Error試験

- 状態：DONE
- 優先度：P0
- 見積もり：10人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14
- 対応AC：AC-01〜AC-22の画面条件
- 依存：AWOP-09-03、AWOP-09-04、AWOP-09-05

## 目的

主要画面で、処理中、空、失敗、操作不能、待機の違いを利用者が判断できるようにする。

## 対象

- [x] Loading、Empty、Error、disabled、WAITINGの共通表示規則を適用する
- [x] Keyboard操作、Label、Focus、Error関連付けを確認する
- [x] 小さい画面で重要操作と解除手順を読めるようにする

## 対象外

- 独自Design System Package
- Animationや高度なTheme機能

## 受け入れ条件

- [x] disabled理由と次の操作が画面上で分かる
- [x] Error後に再試行または対象画面へ移動できる
- [x] 権限のない操作を一瞬でも表示しない

## 検証

- [x] 主要状態のComponent Test
- [x] KeyboardとFocusの確認（静的ARIA／Focus確認とrender integration test。実ブラウザ操作はGUI権限外）
- [x] Role別E2EのUI部分

## 実装メモ

既存のHTML要素と最小限の共通Componentを使い、独自UI Frameworkを作らない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-11-C0](./AWOP-09-11-C0-common-ui-states-accessibility.md) | 5 | 親の先行依存 | DONE |
| [AWOP-09-11-C1](./AWOP-09-11-C1-error-role-responsive-tests.md) | 5 | C0 | DONE |

合計10人日。C0→C1の順で進め、独自UI Frameworkを作らない。

## Coordinator進行記録（2026-09-22）

- AWOP-09-03、AWOP-09-04、AWOP-09-05の親Ticketを`DONE`として確認し、C0の実装依存・受入Evidence依存・Web Write Scopeに競合がないことを確認した。
- C0を`READY`へ昇格後、`none`／`web`でWorker-1へDispatchし、attempt-01のcompleted Report、`npm run check`、`git diff --check`、静的ARIA／Focusとrender Evidenceを確認して`DONE`へ受入した。
- C1をC0受入後に`none`／`web`でDispatchした。attempt-01のpartial Reportをcollect後、attempt-02のcompleted Reportを確認し、既存差分に不足がないこと、typecheck／lint／test／build、targeted render 19件、`git diff --check`を確認して`DONE`へ受入した。
- C0／C1の子ACと親AC（状態表示、disabled理由、Error回復、権限外操作の不可視性、Keyboard／Focus、Role別UI、小画面の解除手順）を統合確認した。実ブラウザ操作はGUI権限外のため、静的ARIA／CSSとrender integration Evidenceを採用し、残る実機確認はfollow-upとして記録した。
