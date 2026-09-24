# AWOP-09-16-R3: Project切り替えメニューの幅調整

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 依存：AWOP-09-16-R2
- 所有Repository：`awop-web`

## 目的

現在利用者表示から開くProject切り替えメニューを、利用者表示領域の幅に縛られないコンパクトな幅で表示する。利用者提供の画面例と後続指示に合わせ、Desktopではメニューを利用者表示の上から開き、Project候補をその右隣に配置する。

## Write Scope

- `src/app/globals.css`
- `tests/current-user/`
- `tests/project-switcher/`

## 対象

- [x] Desktopの利用者メニューの幅を下部の利用者表示領域から独立させ、現在Project名を読みやすく表示する
- [x] Project候補Popupの隣接位置を維持し、メニュー幅の変更で本文やSidebarを押し動かさない
- [x] 390pxではメニューとProject候補を画面幅に収め、横溢れを起こさない

## 対象外

- Project切り替えのAPI・認可・遷移、利用者表示のデータと操作、メニュー項目の追加
- 独立したProject一覧画面の復活

## 受け入れ条件

- [x] 1440pxで利用者メニューは利用者表示領域より広い約280px（目安260〜320px）とし、空白が目立つ大きさにしない。長いProject名は自然に折り返す。メニューは利用者表示の上から開き、Project候補はその右隣に開く
- [x] 1440pxでSidebarと本文の配置が動かず、Project候補の選択・現在の印・別Projectへの遷移を維持する
- [x] 390pxで利用者メニューとProject候補に横溢れがなく、Navigationから開閉・選択できる
- [x] Keyboard、Escape、Focus復帰、外側クリックを退行させない

## 検証

- [x] 変更に応じた対象TestとWebのTypecheck・Lint・Build・`git diff --check`
- [x] CoordinatorがChromeの1440px／390pxでメニュー幅、候補位置、横溢れ、操作を確認

## 開始条件

AWOP-09-16-R2を受入済み。仕様・Webの既存Group Branchは`coordination/awop-09-16-project-switcher`。開始時Baseは仕様`9c0f4ad`、Web`77737e8`。両Worktreeはcleanで固定Workerに同じWrite Scopeの進行中Ticketはない。API・認可変更や外部Gateは不要。
