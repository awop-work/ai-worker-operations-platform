# AWOP-09-15: 利用画面のログインユーザー表示

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：5人日
- 対応要件：[02](../../../requirements/02-project-access.md) 4.2、[09](../../../requirements/09-interface-and-artifacts.md) 15.3
- 依存：AWOP-02-01、AWOP-09-13-R2
- 所有Repository：`awop-control-plane`、`awop-web`

## 目的

Project利用画面とProject選択画面に、現在ログイン中の利用者を識別できる表示領域を置く。画面確認用の認証省略プレビューでも、同じUIへサンプルの利用者情報を渡して確認できるようにする。

## 対象

- [ ] 既存Application Sessionに結び付く利用者の安全な表示名をsame-origin APIで取得する
- [ ] 共有ShellとProject選択画面にログインユーザーの表示領域を設け、Desktopと小画面で読めるようにする
- [ ] 認証省略プレビューではサンプル利用者名を応答し、ログイン後の表示領域を実Componentで確認する

## 対象外

- GitHub OAuth開始・Callback、Session発行、ログイン画面、プロフィール編集、外部Avatar取得、Role／Permission変更

## 受け入れ条件

- [ ] 認証済み利用者のアプリ内表示名を優先し、未設定時はGitHubアカウント名を表示する。Internal ID、Token、Cookie、メールアドレスを表示しない
- [ ] 未認証・失効Sessionは利用者情報を返さず、画面も架空のログイン名を表示しない。取得失敗時は本文を隠さず、利用者領域に状態を示す
- [ ] Project選択、概要、Task、承認、設定へ移動しても利用者領域が表示され、Desktop／390pxで他のNavigationと重ならず、Keyboard／Focusで読める
- [ ] 認証を省く画面プレビューでも、サンプル利用者を表示したログイン後の画面をChromeで確認できる

## 検証

- [ ] C0の認証・失効・表示名fallback・情報最小化の対象Testと必要な実DB確認
- [ ] C1のAPI parser、共有Shell render、取得失敗、Desktop／390pxの対象Testと実画面確認
- [ ] 所有RepositoryのTypecheck・Lint・対象Test・Build、`git diff --check`

## 子チケット

| 子 | 人日 | 所有Repository | 依存 | 状態 |
| --- | ---: | --- | --- | --- |
| [AWOP-09-15-C0](./AWOP-09-15-C0-current-user-api.md) | 2 | `awop-control-plane` | AWOP-02-01 | READY |
| [AWOP-09-15-C1](./AWOP-09-15-C1-current-user-shell.md) | 3 | `awop-web` | C0の固定DTO、AWOP-09-13-R2 | READY |

## Coordinator開始判断（2026-09-25）

利用者の実画面確認で、共有Shellにログインユーザー表示領域がないことを確認した。既存WebはProject本文だけを表示し、Control PlaneにはGitHub OAuth／Logout Routeと表示名fallbackがあるが、現在の利用者を取得するAPIはない。C0でSessionに結び付いた最小DTOを固定し、C1で共有UIに接続する。認証省略プレビューはProduction認可を変更せず、同じAPI Contractのサンプル応答を使う。Group Branchは`coordination/awop-09-15-current-user-area`、Integration targetは受入済み`coordination/awop-09-14-task-comments`。仕様・Control Plane・Webの各Branchは同名で作成し、開始時Baseは仕様`5be4b8d`、Control Plane`882dbcf`、Web`9a63d6f`。全WorkerはIDLE、各Worktreeはcleanである。
