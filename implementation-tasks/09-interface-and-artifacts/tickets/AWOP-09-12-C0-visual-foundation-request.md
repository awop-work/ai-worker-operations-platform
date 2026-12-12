# AWOP-09-12-C0: Console v7視覚基盤と既存Request画面

- 状態：DONE
- 優先度：P1
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14
- 親チケット：AWOP-09-12
- 依存：AWOP-09-11-R1の受入済みWeb成果
- 所有Repository：`awop-web`

## Write Scope

- `src/app/globals.css`
- `src/app/layout.tsx`
- `src/app/page.tsx`
- `src/app/request-contract-approval.tsx`
- `tests/request-contract-approval.test.ts`
- `tests/request-contract-approval-scope.test.ts`
- `tests/request-contract-approval/scope.integration.test.ts`

## 目的

v7の落ち着いた明色・線・文字・密度を既存Webの共通CSSへ適用し、LandingとRequest／Task Contract承認画面を同じ視覚体系へ揃える。

## 対象

- [x] 既存ClassとComponentを優先し、背景・Surface・文字・Semantic state・Focus・Buttonの共有Tokenを整理する
- [x] 既存Request画面の情報階層と操作状態を新しいTokenに合わせる
- [x] 明色化に伴う通常文字・状態文字・Focus・disabledの可読性を確認する

## 対象外

- 新規Navigation／Route／API、Project Dashboard／Task／Human Gate／設定画面の個別レイアウト
- 外部Font・Runtime、Prototypeの固定幅・疑似Data・inline styleの移植
- Contract承認の権限・業務判定・通信契約変更

## 受け入れ条件

- [x] LandingとRequest／承認画面がv7の視覚体系に馴染み、既存の承認・Error・disabled・Loading経路を維持する
- [x] 共有Tokenが後続画面に適用でき、文字／状態／Focusに十分なコントラストがある
- [x] 小画面と長い文面でも横溢れせず、Keyboard操作とskip linkが機能する

## 検証

- [x] Request承認の対象render／scope TestとTypecheck／対象Lint
- [x] Desktop／小画面の描画、Focus、長文・状態表示の確認
- [x] `git diff --check`

## 実装メモ

参照は`detailed-design/ui/references/awop-console-v7/README.md`と同DirectoryのHTML。Request／承認画面にはv7の直接対応画面がないため、既存の情報と操作を維持して視覚基盤だけを適用する。`support.js.txt`をImportしない。後続子Ticketは`globals.css`を変更しない。
