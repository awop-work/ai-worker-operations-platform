# AWOP-09-19-C9: Project設定と本人メニューの表示・操作

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：5人日
- 対応要件：[04](../../../requirements/04-workflow.md) 7.7、[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親：AWOP-09-19
- 依存：AWOP-09-19-C1、AWOP-09-19-C5、AWOP-09-19-C8
- 所有Repository：`awop-web`

## 目的

Project設定はProjectの操作だけに絞り、本人Runner・ログアウトなどは利用者メニューへ置く。

## Write Scope

- `src/app/project-settings/`
- `src/app/runner-settings/`
- `src/app/current-user/`
- `src/app/projects/[projectId]/layout.tsx`
- `src/app/globals.css` の本人メニューに必要な範囲
- `tests/current-user/`（本人メニューのTest）
- `tests/project-settings/`（Project設定のTest）
- `tests/runner-settings/`（Runner表示のTest）
- `tests/preview/fixtures.ts`（C9のChrome受入に必要な設定・本人RunnerのFixture）
- `tests/preview/fixtures.test.ts`（上記FixtureのTest）
- `tests/preview/server.ts`（C9のChrome受入に必要な設定・本人Runner・Logoutのローカル応答）

## 対象

- [ ] 設定状態を「設定済み」「未設定」に整理し、「現在値」マーカーと標準Role一覧を外す
- [ ] 自動Commit・Push・Draft PRのON/OFFはC5の保存APIに接続し、Adminだけが操作できる。Member／Viewerは現在値と操作不可を確認できる
- [ ] Role表示名を「管理者」「メンバー」「閲覧者」にする
- [ ] RepositoryとAI Provider／AdapterのPanelの高さを揃える
- [ ] 接続Runner・Runner導入をProject設定から本人メニューに移し、本人のRunnerだけを示す。実動作するLogoutを加える。本人設定は後で加えられる構造にし、実在する画面がある場合だけ導線を置く
- [ ] 「安全側の扱い」「配布物の検証」「Webと同じOrigin」、processor・未検証配布物・配布情報未取得・ホスト名非表示の説明を通常画面から外す。導入には対応OSと安全な取得導線だけを示す

## 対象外

- ZIPをDMGに変えること、Server側の配布検証・認可の緩和
- 本人プロフィール編集機能の新設。設定導線は実在する本人設定がある場合に限る

## 受け入れ条件

- [ ] Admin／Member／Viewerで正しい現在値・操作可否を示し、ON/OFF保存後の再読込と競合時の再取得が機能する
- [ ] 本人メニューで本人Runner接続状態・導入・Logoutが確認でき、他人のRunnerが見えない
- [ ] Project設定の指定した内部向け説明がなくなり、配布検証はServer側に残る
- [ ] 1440px／768px／390pxでPanel・本人メニューが収まり、Keyboard／Focus／Escapeが機能する

## 検証

- [ ] Render／Interaction／API Client Test、Typecheck、Lint、Build、`git diff --check`、CoordinatorのChrome確認
