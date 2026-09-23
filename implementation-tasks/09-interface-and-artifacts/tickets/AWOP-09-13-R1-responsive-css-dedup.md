# AWOP-09-13-R1: Dashboard系390px Responsive規則の重複整理

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 親チケット：AWOP-09-13
- 依存：AWOP-09-13-C2、AWOP-09-13-C3
- 所有Repository：`awop-web`

## Write Scope

- `src/app/project-dashboard/project-dashboard.module.css`

## 目的

C2統合後のProject一覧／Dashboard／Task詳細の390px Responsive規則に残る重複宣言を整理し、親の「重複した視覚規則を残さない」条件を閉じる。

## 対象

- [x] 390px対象の同一Selector・同一Propertyの重複宣言を統合する
- [x] 900px／560pxのCascadeとProject一覧・Dashboard・Task詳細の余白を維持する

## 対象外

- 新しい見た目、Component、API、認可、状態遷移、他画面の変更

## 受け入れ条件

- [x] 対象Responsive規則に不要な同一宣言が残らない
- [x] 1440px／390pxの3画面で幅・余白・重要情報の表示がC2受入時から退行しない

## 検証

- [x] CSS差分と`git diff --check`
- [x] Web Buildと実Component＋実CSSのDesktop／小画面描画

## 受入Evidence

- Workerは重複した`padding-top: 16px`の再宣言1行のみ削除し、CSS重複検査、Web Build、`git diff --check`に成功した。900px／560pxのCascade順と幅指定は維持される。
- Coordinatorが変更後の実Component＋実CSSをChromeでProject一覧／Dashboard／Task詳細の1440px／390pxに再描画した。各画面でDocument幅はViewport以下、余白と主要情報はC2受入時から退行なし。
