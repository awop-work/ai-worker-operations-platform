# AWOP-09-16: ワークスペース型のProject切り替え

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：3人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、[02](../../../requirements/02-project-access.md) 4.5
- 依存：AWOP-09-13-R2、AWOP-09-15
- 所有Repository：`awop-web`

## Write Scope

- `src/app/projects/[projectId]/layout.tsx`の共有NavigationとProject表示
- `src/app/project-switcher/`の切り替えUI
- `src/app/globals.css`の共有Navigation表示
- `tests/project-switcher/`の対象Test
- `tests/console-navigation/`のNavigation回帰Test

## 目的

利用中のProjectを左Navigation下部の選択ボタンとして示し、押すとSidebarの右側に重なる選択Popupで参加中のProjectを選べるようにする。利用者提供の画面例にある「現在のワークスペースを押して隣に選択肢を開き、現在の選択に印を付ける」操作を、AWOPのProject切り替えに適用する。色・ブランド・アカウント機能は模倣しない。

## 対象

- [ ] DesktopのSidebar下部に現在のProject名と開閉を示す選択ボタンを置き、展開時はSidebarの右隣に重なる選択Popupを表示する
- [ ] 既存の参加中Project一覧APIを再利用し、各Project名、現在の選択印、他Projectへの導線を表示する
- [ ] 390pxでは既存の折りたたみNavigationを開いたときだけ同じ切り替え操作に到達できるようにする
- [ ] Project選択画面 `/projects` は初回入口として残し、切り替え一覧からも到達可能にする

## 対象外

- Project作成、招待、Membership変更、別アカウント追加・切り替え、Logout、権限変更
- Control Plane API・認可規則、Project選択画面全体の再設計、外部UI Library・Icon・Fontの導入

## 受け入れ条件

- [ ] 参加中のProjectが複数ある場合、現在のProjectに印が付き、別Projectを選ぶとそのProjectの概要へ遷移する。選択後のSidebarと本文が同じProjectを示す
- [ ] 一覧には既存APIが返した参加中Projectだけを示す。取得中、空、失敗時を区別し、失敗時は再試行できる。未取得のProject名や参加していないProjectを捏造しない
- [ ] Desktop 1440pxでは選択PopupがSidebarの右側に重なり、Sidebar内部のスクロールや本文の再配置を起こさない。390pxでは展開メニュー内に収まり、長いProject名でも横溢れしない。既存の利用者表示を押し隠さない
- [ ] ボタンは開閉状態を伝え、Keyboardで開閉・項目選択ができる。Escapeと外側クリックで閉じ、Escape後は選択ボタンへFocusが戻る
- [ ] 既存のProject画面Navigation、Project選択画面、Task・承認・設定への導線と本文Focus復帰を退行させない

## 検証

- [ ] 切り替え一覧の表示・選択・Loading／Error／Retry・Keyboard／Focusの対象Test
- [ ] WebのTypecheck・Lint・対象Test・Build・`git diff --check`
- [ ] CoordinatorがChromeの複数Projectサンプルで1440px／390pxの切り替えと表示を確認

## 開始条件

AWOP-09-13-R2の共有Navigation、AWOP-09-15の利用者領域、参加中Project一覧APIは受入済み。新しいAPI・Schema・外部Serviceは不要。仕様・WebのGroup Branchは`coordination/awop-09-16-project-switcher`、Integration targetは`coordination/awop-09-15-current-user-area`。開始時Baseは仕様`14b43ff`、Web`4913d0f`。両Worktreeはclean、固定WorkerはIDLEで、他の進行中TicketとWrite Scopeは重ならない。
