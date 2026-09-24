# AWOP-09-17-C0: 共通Shellと視覚基盤

- 状態：BACKLOG
- 優先度：P1
- 見積もり：3人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 依存：AWOP-09-16-R3
- 所有Repository：`awop-web`

## 目的

全画面が使うNavigation、利用者領域、ページ枠の階層と文字・色・余白の基準を整える。

## Write Scope

- `src/app/globals.css`
- `src/app/projects/[projectId]/layout.tsx`
- `src/app/current-user/`
- `src/app/project-switcher/`
- `tests/current-user/`
- `tests/project-switcher/`

## 対象

- [ ] 現行の淡い背景と落ち着いた色調を起点に、本文・見出し・補助情報の読みやすい階層を設ける
- [ ] Navigation、利用者領域、本文幅と余白、Focus／Hoverを画面共通で整える

## 対象外

- API、Project切り替えの動作、Navigation項目、画面固有のデータ表示
- 外部Font、画像、新規Packageの追加

## 受け入れ条件

- [ ] 1440pxでSidebar、本文、現在利用者とProjectメニューに自然な強弱があり、長いProject名が読める
- [ ] 390pxでNavigation、メニュー、本文が横溢れせず既存の開閉・選択ができる
- [ ] Keyboard、Focus復帰、Escape、Reduced Motion、既存の状態表示を維持する

## 検証

- [ ] 変更に応じた対象Test、Typecheck、Lint、Build、`git diff --check`
- [ ] CoordinatorのChrome 1440px／390px実表示確認

## 開始条件

AWOP-09-16-R3はDONE。仕様Base `6c2ab73`、Web Base `417ad1a`。専用Group Branchは`coordination/awop-09-17-ui-refinement`。C1／C2はC0受入後にDispatchする。
