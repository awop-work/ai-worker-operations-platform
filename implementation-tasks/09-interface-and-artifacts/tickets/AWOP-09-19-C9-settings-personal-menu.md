# AWOP-09-19-C9: Project設定と本人メニューの表示・操作

- 状態：DONE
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
- `src/app/projects/[projectId]/settings/page.tsx`（Admin限定の直接到達制御）
- `src/app/globals.css` の本人メニューに必要な範囲
- `tests/current-user/`（本人メニューのTest）
- `tests/project-settings/`（Project設定のTest）
- `tests/runner-settings/`（Runner表示のTest）
- `tests/preview/fixtures.ts`（C9のChrome受入に必要な設定・本人RunnerのFixture）
- `tests/preview/fixtures.test.ts`（上記FixtureのTest）
- `tests/preview/server.ts`（C9のChrome受入に必要な設定・本人Runner・Logoutのローカル応答）

## 対象

- [x] 設定状態を「設定済み」「未設定」に整理し、「現在値」マーカーと標準Role一覧を外す
- [x] Project設定には操作権限の編集、権限Matrix、現在のユーザーの権限一覧を置かず、参加者ごとのRole割当を保つ
- [x] 自動Commit・Push・Draft PRのON/OFFはC5の保存APIに接続し、Adminだけが設定画面で現在値を確認・操作できる。Member／Viewerには設定画面と導線を表示しない
- [x] Role表示名を「管理者」「メンバー」「閲覧者」にする
- [x] Repository連携のPanelを他の設定Panelと揃え、廃止済みのProject単位のAI Provider／Adapter許可項目を表示しない
- [x] 接続Runner・Runner導入をProject設定から本人メニューに移し、本人のRunnerだけを示す。実動作するLogoutを加える。本人設定は後で加えられる構造にし、実在する画面がある場合だけ導線を置く
- [x] 「安全側の扱い」「配布物の検証」「Webと同じOrigin」、processor・未検証配布物・配布情報未取得・ホスト名非表示の説明を通常画面から外す。導入には対応OSと安全な取得導線だけを示す

## 対象外

- ZIPをDMGに変えること、Server側の配布検証・認可の緩和
- 本人プロフィール編集機能の新設。設定導線は実在する本人設定がある場合に限る

## 受け入れ条件

- [x] Adminは正しい現在値を確認・操作でき、ON/OFF保存後の再読込と競合時の再取得が機能する。Member／ViewerにはProject設定の導線と設定本文を表示しない
- [x] Project設定に操作権限編集・権限Matrix・現在のユーザーの権限一覧が表示されず、メンバー管理から参加者のRoleを割り当てられる
- [x] Project単位のAI Provider／Adapter許可項目を表示しない
- [x] 本人メニューで本人Runner接続状態・導入・Logoutが確認でき、他人のRunnerが見えない
- [x] Project設定の指定した内部向け説明がなくなり、配布検証はServer側に残る
- [x] 1440px／768px／390pxでPanel・本人メニューが収まり、Keyboard／Focus／Escapeが機能する

## 検証

- [x] Render／Interaction／API Client Test、Typecheck、Lint、Build、`git diff --check`、CoordinatorのChrome確認

## 再監査（2026-09-27）

Web PR #12 Head `2e75372c` の本人メニューとProject設定をChromeで確認した。本人RunnerとLogoutは表示される一方、導入文言 `公式配布から取得` は残り、C9の対象・受け入れ・検証チェックは未確認のままDONEと記録されていた。Group Branch作業ツリーにはRunner設定の未Commit差分があり、PR Headの成果として確認できない。差分の所有・Scopeを保護し、現行要件とPR実体から各チェックを再判定する。現行の要件09 14.1／14.2と利用者の後続指示に合わせ、Project設定はAdminだけに表示し、Provider／AdapterのProject許可項目は廃止する。

## Coordinator Review（attempt-06）

partial Reportを回収した。Group Branch commit `a56fcb4`はProject設定の権限Editor除去のみで、本人Runner／Logoutの差分は未Commitのまま。`npm run preview:check`の未認証readiness probeはPreview fixtureの401と食い違うが、C9のWrite Scope外であり、C30のPreview整備で修正する。現行要件と照合すると、Project設定のMember／Viewer導線と直接画面、Project単位のProvider／Adapter許可Panelが残っている。Admin限定とPanel廃止を実装し、C9の残る差分をScope限定でGroup BranchへCommitしてから再審査する。

## Coordinator Acceptance（attempt-07）

Group Branch commit `0aca2bcc5ad95aef28e15ac31e9ac1754432dffd`の19 Pathを照合した。Adminの設定導線と直接画面、Member／Viewerの非表示、Provider／Adapter Panel除去、本人Runner／Logout、設定ON/OFFのAPI接続を実差分とFocused Testで確認した。Workerの47件のFocused Test、Typecheck、Lint、Build、差分検査は成功。Coordinatorは隔離PreviewのChromeでAdmin／Member／Viewerの到達境界、390px／768px／1440pxの横はみ出しなしと本人Popupを確認した。`preview:check`のreadiness probe不整合はC30のScopeへ引き継ぐ。
