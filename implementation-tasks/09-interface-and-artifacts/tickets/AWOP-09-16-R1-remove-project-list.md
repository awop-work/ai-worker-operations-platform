# AWOP-09-16-R1: 独立したProject一覧画面の廃止

- 状態：READY
- 優先度：P1
- 見積もり：3人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、[02](../../../requirements/02-project-access.md) 4.5
- 依存：AWOP-09-16
- 所有Repository：`awop-web`

## 目的

Projectの選択を利用画面の切り替えボタンへ一本化し、独立したProject一覧画面とその導線をなくす。

## Write Scope

- `src/app/page.tsx`と`src/app/projects/page.tsx`の入口
- `src/app/project-entry/`の入口状態と遷移
- `src/app/projects/[projectId]/layout.tsx`の共有NavigationとBrand導線
- `src/app/project-switcher/`の選択Popup
- `src/app/project-dashboard/project-dashboard.tsx`と`src/app/project-dashboard/project-dashboard.module.css`の旧一覧画面
- `src/app/globals.css`の旧一覧・切り替え表示
- `tests/console-navigation/`、`tests/project-switcher/`、`tests/project-dashboard/`、`tests/current-user/`の対象Test

## 対象

- [ ] Sidebarの「プロジェクト一覧」と切り替えPopupの「プロジェクト一覧を開く」を除く
- [ ] AWOP Brandは現在のProject概要へ戻る導線とし、独立一覧を開かない
- [ ] `/`と既存の`/projects`から、参加中Projectの概要へ入れるようにする。入口で一覧画面を表示しない
- [ ] 一覧画面専用の未使用UIとTestを整理する

## 対象外

- 参加中Project一覧API、Project Membership・認可、Project切り替えPopupそのものの廃止
- Project作成、招待、最近使ったProjectの永続化、Control Planeの変更

## 受け入れ条件

- [ ] Project利用画面、切り替えPopup、トップ、`/projects`に独立した「プロジェクト一覧」画面・導線がなく、切り替えPopupには参加中Projectだけが並ぶ
- [ ] 参加中Projectがあるとき、`/`と`/projects`からAPIが返した参加中Projectの概要へ遷移する。未取得や非参加Projectへ遷移しない
- [ ] 参加中Projectがない場合と取得失敗時は理由を表示し、失敗時は再試行できる。無限遷移や架空Projectの表示をしない
- [ ] 既存のProject画面の概要・Task・承認・設定導線、現在利用者表示、390pxの折りたたみNavigationと切り替え操作が維持される
- [ ] 旧一覧画面を前提にしたTestを新しい入口・導線の振る舞いへ更新し、KeyboardとFocusを退行させない

## 検証

- [ ] 入口の参加中・空・失敗／再試行、PopupとNavigationの対象Test
- [ ] WebのTypecheck・Lint・対象Test・Build・`git diff --check`
- [ ] CoordinatorがChromeで`/`、`/projects`、1440px／390pxの導線を確認

## 開始条件

AWOP-09-16を受入済み。同Ticketにあった「Project選択画面を残す」条件は、利用者の後続要望により本Follow-upが置き換える。仕様・Webの既存Group Branchは`coordination/awop-09-16-project-switcher`、Integration targetは`coordination/awop-09-15-current-user-area`。開始時Baseは仕様`2c7194e`、Web`519a941`。両Worktreeはclean、固定WorkerはIDLEで、他の進行中TicketとWrite Scopeは重ならない。
