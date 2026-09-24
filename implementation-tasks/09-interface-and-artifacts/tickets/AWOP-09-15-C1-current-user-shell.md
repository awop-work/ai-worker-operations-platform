# AWOP-09-15-C1: 共有Shellのログインユーザー表示

- 状態：READY
- 優先度：P1
- 見積もり：3人日
- 対応要件：[02](../../../requirements/02-project-access.md) 4.2、[09](../../../requirements/09-interface-and-artifacts.md) 15.3
- 親チケット：AWOP-09-15
- 依存：AWOP-09-15-C0の固定DTO、AWOP-09-13-R2の共有Shell
- 所有Repository：`awop-web`

## Write Scope

- `src/app/projects/[projectId]/layout.tsx`と共有Navigation／CSS
- `src/app/project-dashboard/`のProject選択画面への接続部分
- 現在利用者の専用API Client／表示Component・対象Test

## 目的

認証後の利用画面に、現在ログイン中の利用者を常に分かる形で表示する。

## 対象

- [ ] same-origin `GET /api/auth/me`から表示名だけを読み、Project共通ShellとProject選択画面に表示する
- [ ] DesktopはNavigation内の独立したユーザー領域、小画面はMenu内で確認できる配置にする
- [ ] 読込中・未認証・取得失敗を扱い、架空のユーザー名をProduction画面へ表示しない

## 対象外

- 認証・認可のClient実装、ログイン画面、OAuth開始、Logout操作、プロフィール編集、外部Avatar

## 受け入れ条件

- [ ] 表示名がProject選択・概要・Task・承認・設定の画面で確認でき、Navigation操作で消えない
- [ ] 未認証／失効／取得失敗では利用者情報を捏造せず、画面本文の閲覧・既存Error表示を壊さない
- [ ] 1440px／390pxで文字が切れず、MenuのEscape／Focus・Keyboard操作とreduced-motionを保つ
- [ ] 認証省略プレビューのサンプルAPIでも実Componentにサンプル利用者名を表示できる

## 検証

- [ ] API parser・Component render・失敗系の対象Test
- [ ] Typecheck・Lint・対象Test・Build・`git diff --check`
- [ ] CoordinatorがChromeでProject選択とProject内画面のDesktop／390pxを確認

## Coordinator開始判断（2026-09-25）

C0の公開DTOは`GET /api/auth/me`の`{ displayName: string }`に固定した。C0のProduction接続は未完了だが、C1は固定DTOと認証省略プレビューのサンプル応答で独立に実装・局所検証できる。最終受入ではC0の実Routeとの統合とChrome実画面を確認する。AWOP-09-13-R2の共有Shellは受入済みで、C0とRepository／Write Scopeは重ならない。Webの本Group Branchはcleanである。
