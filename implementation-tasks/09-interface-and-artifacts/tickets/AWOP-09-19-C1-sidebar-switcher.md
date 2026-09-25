# AWOP-09-19-C1: サイドバーとProject切り替え

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：3人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 親：AWOP-09-19
- 依存：AWOP-09-18-C0、AWOP-09-16-R2
- 所有Repository：`awop-web`

## 目的

利用者表示領域から開くProject切り替えを、サイドバー外で切れない読みやすいメニューに直す。

## Write Scope

- `src/app/globals.css`
- `src/app/projects/[projectId]/layout.tsx`
- `src/app/current-user/CurrentUser.tsx`
- `src/app/project-switcher/ProjectSwitcher.tsx`
- `tests/console-navigation/`
- `tests/current-user/`
- `tests/project-switcher/`

## 対象

- [ ] 添付Screenshotのような横方向の切れを解消し、参加Projectをすべて表示・選択できる
- [ ] サイドメニューの「ワークスペース」、利用者名の前の「現在の利用者」を除く
- [ ] 利用者メニューはProject切り替え以外の本人操作を後続C5で加えられる配置にする。存在しない設定やLogoutのダミー操作は置かない

## 対象外

- Project切り替えの認可・API変更、本人設定・Runner・Logoutの本体（C5）
- Task／承認／Project設定の本文

## 受け入れ条件

- [ ] 1440px／768px／390pxでProject切り替え一覧が画面内に収まり、長いProject名を読める
- [ ] 複数Project切り替え、現在Project、Loading／Error／Retry、Escape／外側Click／Focusが維持される
- [ ] サイドバーと利用者領域の指定文言だけが除かれ、他の操作を隠さない

## 検証

- [ ] 対象Render／Interaction Test、Typecheck、Lint、Build、`git diff --check`
- [ ] CoordinatorのChromeで添付Screenshotの再現条件と3幅を確認
