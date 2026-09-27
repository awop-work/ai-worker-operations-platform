# AWOP-09-16-R2: 利用者メニューからのProject切り替え

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、[02](../../../requirements/02-project-access.md) 4.5
- 依存：AWOP-09-16-R1、AWOP-09-15
- 所有Repository：`awop-web`

## 目的

画面下部の現在利用者表示を押してメニューを開き、そのメニュー内の現在Project行から参加中Projectを選べるようにする。利用者提供の画面例にある、利用者領域から開くメニューと隣接したワークスペース選択の操作位置をAWOPへ適用する。

## Write Scope

- `src/app/current-user/`
- `src/app/project-switcher/`
- `src/app/projects/[projectId]/layout.tsx`
- `src/app/globals.css`
- `tests/current-user/`
- `tests/project-switcher/`
- `tests/console-navigation/`

## 対象

- [x] Sidebar下部の現在利用者表示をメニューを開くボタンとし、Project選択専用の常設ボタンをなくす
- [x] 利用者メニューに現在Project行を置き、そこから参加中Projectの選択肢を開く。Desktopでは最初のメニューをSidebar内の利用者表示の上に開き、Project選択肢をその右隣に開く。390pxでは画面幅に収める
- [x] 現在利用者名と現在Project名、選択中の印、他Projectへの導線を保つ。Project名は利用者メニューを開かなくてもHeaderに表示する
- [x] 利用者情報の取得中・失敗時にもProject切り替えへ到達できるようにし、既存の利用者情報の再試行を保つ

## 対象外

- 別アカウント追加・切り替え、Logout、Project作成・招待、Workspace設定、Control Plane API・認可変更
- ユーザーのメールアドレスやアイコンなど、現行DTOにない値の追加
- 独立したProject一覧画面の復活

## 受け入れ条件

- [x] Desktopと390pxで利用者表示のクリックからメニューを開ける。独立したProject選択ボタンはなく、メニュー内の現在Project行から参加中Projectの選択肢を開ける
- [x] 選択肢にはAPIが返した参加中Projectだけを表示し、現在のProjectに印を付ける。別Projectを選ぶと概要へ遷移し、メニューを開く前からHeaderに現在Project名を表示する。メニュー内の現在Project名と本文も一致する
- [x] Desktopの利用者メニューはSidebar内の利用者表示の上に重なり、Project選択Popupはその右隣に開く。Sidebarと本文を押し動かさない。390pxでは横溢れせず、折りたたみNavigationを開いて利用者領域から操作できる
- [x] 2段階の開閉状態をKeyboardに伝え、Enter／Space、Escape、外側クリックで操作できる。EscapeはProject選択肢、利用者メニューの順に一段ずつ閉じ、Focusは直前の開閉ボタンへ戻る。390pxで利用者メニューを閉じてもNavigationは開いたままにする
- [x] 利用者情報とProject一覧のLoading・Error・Retryを区別し、利用者情報の失敗でProject切り替えを塞がない。架空の利用者名やProjectを表示しない
- [x] 既存の概要・Task・承認・設定導線と現在利用者表示を退行させない

## 検証

- [x] 利用者表示・メニュー・Project選択・Loading／Error／Retry・Focusの対象Test
- [x] WebのTypecheck・Lint・対象Test・Build・`git diff --check`
- [x] CoordinatorがChromeの複数Projectサンプルで1440px／390pxとKeyboard操作を確認

## 開始条件

AWOP-09-16-R1とAWOP-09-15を受入済み。AWOP-09-16にあった独立したProject選択ボタンの配置は、利用者の後続指示と画面例に従い本Follow-upが置き換える。仕様・Webの既存Group Branchは`coordination/awop-09-16-project-switcher`、Integration targetは`coordination/awop-09-15-current-user-area`。開始時Baseは仕様`e255cc7`、Web`389759d`。両Worktreeはclean、固定WorkerはIDLEで、他の進行中TicketとWrite Scopeは重ならない。
