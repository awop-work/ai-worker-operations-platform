# AWOP-09-19-C19-R17: PCサイドメニューの開閉

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 所有Repository：awop-web
- Environment Profile：none
- 対応要件：2026-10-08利用者指示「サイドメニューを開閉できるようにする」、requirements/09-interface-and-artifacts.md 14の既存navigation
- 対応AC：PCの開閉と本文幅、復帰操作、既存mobile/accessibility/権限の維持
- 依存：AWOP-09-19-C19-R16（DONE）
- Group Branch：coordination/sidebar-collapse-20261008
- 開始Head：544e00fb234328ea9bb8a4deccbcb6a675408ffb

## 目的

PCでもProjectのサイドメニューを縮めて本文を広く使え、左端に残るアイコンから画面移動・メニュー再表示ができるようにする。

## 方針

既存PCメニューは初期表示で開く。閉じたときは左端に幅56〜64px程度の細いアイコン列を残し、残りの領域を本文へ戻す。ホーム（現在Projectのdashboard）、タスク、承認、プロジェクト構成、権限がある場合の設定へ移動できる。再表示toggleもアイコン列から常に操作できる。同じProject内のページ移動中はshared layoutの開閉状態を維持する。既存navigationを共有して重複管理せず、名称はaccessible labelとhover/focus時の説明で確認できる。新しい画面・外部依存・再読込の状態永続化は追加しない。既存720px以下のmobile menu開閉/移動後close/Escapeを維持する。

## Write Scope

全Command/Sourceの実CWDはOwner Sessionから cd dist/r17-sidebar-integration した専用linked worktree。branch coordination/sidebar-collapse-20261008を開始前に確認する。元Sessionや通常checkoutのRequest/Impact Analysis差分を書き換えない。ReportはGit root相対Pathで記載。

- `src/app/projects/[projectId]/layout.tsx`
- `src/app/globals.css`
- `tests/console-navigation/navigation.render.test.tsx`
- `tests/console-navigation/sidebar.interaction.test.tsx`
- `dist/r17-sidebar-integration/` の局所生成物/必要依存。

## 受け入れ条件

- [x] PCで同じtoggleから開閉でき、閉じたとき本文幅を広げ、toggleは常に操作できる。
- [x] 初期PC openとProject内ページ移動時の状態維持を確認する。閉じてもホームと既存navigationのアイコン列が残り、リンクから遷移でき、現在位置・権限制御・accessible label・focus-visibleが整合する。非表示の文字/詳細要素はfocus対象にしない。
- [x] 既存mobileの開閉・Escape/移動後close、現在位置・Project名・本人メニュー/Project切替とRole別設定権限を保持する。画面幅を変えてもメニューへ復帰できる。
- [x] 必要typecheck/Test compile/対象navigation・開閉interaction/対象Lint/diff checkが成功。Coordinatorが通常Sourceへ限定反映しユーザーの画面へ接続したことを確認する。

## 作業と検証

共通React/Next.js/UI-UXスキルと実行先AGENTSを使い、既存構造を保つ局所変更にする。read-only既存node_modulesへのリンクは可だがリンク先や元Sessionの依存を変更しない。Read-onlyリンクが使えなければ専用worktreeで独立依存を用意し、他Sourceを持ち込まない。toggleの開閉・再表示と非表示focus、mobileの回帰を実componentのinteractionで確認する。単純なCSS文字列だけのTestにしない。不要なリファクタリング/外部依存/全体TestやBuildの機械的反復を行わない。スクリーンショット等のviewport確認が可能ならReportに結果を含め、未実施は成功に含めない。

## 対象外

WorkerによるCommit/Push/PR作成、仕様Repository/正式Ticket/Summary編集、Web以外の変更、再起動/DB/署名配布、Scope/Context3/Impact Analysis変更、新しいデザインシステム。利用者は機能追加とローカル反映を依頼しており、今回はCommit/Push/PRを行わない。

## 利用者訂正と差戻し

上部に常設の専用バーを追加したattempt01の実装は利用者が不適切と指摘したため受入しない。attempt02ではtoolbarと高さ変更を撤去し、小さなtoggleに変更して通常/Sessionの4 Sourceへ限定反映済み。2026-10-08の追加指示により、閉じたときに復帰buttonだけを残す方式をアイコン列へ変更する。参照画像は左端に家などのアイコンが縦に並び、その右側の詳細sidebarが開閉する構造。AWOPでは既存の画面リンクを同じように縮小表示し、画像の色やChatGPT固有の機能を追加しない。元の開いた状態の配置・高さとmobile操作を保つ。attempt02は未受入のまま、同じTicketで修正する。

## Coordinator受入確認

attempt03のReportと4ファイルの実差分を確認し、回収した。型検査・Test compile・対象12テスト・対象Lint・CSS構文/既存配置比較・diff checkの成功Evidenceを確認。通常WebとSessionへ同じ4ファイルのみ反映し、他の未Commit Sourceのhashを維持した。実ChromeのPC画面で幅60pxのアイコン列、本文の拡張、ホームへのTab/Enter移動、遷移後の縮小状態維持、toggleによる元のsidebar復帰を確認。mobileとRole別設定の回帰は対象テストで確認し、実mobile viewportは未確認。Commit/Push/PRは行っていない。
