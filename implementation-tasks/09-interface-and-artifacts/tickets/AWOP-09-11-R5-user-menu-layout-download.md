# AWOP-09-11-R5: 名前メニューの配置・開閉とRunnerダウンロード表示を修正

- 状態：DONE
- 優先度：P0
- 関連親チケット：AWOP-09-11
- 依存：AWOP-09-11-R4（DONE）
- Execution Repository：`awop-web`
- Environment Profile：`none`
- Group：AWOP-09-11
- Integration target：develop
- Group Branch：coordination/awop-release-demo-20261001
- Base：develop `278fe264` + 受入済みR4差分

## 目的

利用者の名前メニューのスクリーンショットで、ProjectとRunnerの見出し・余白が揃わず、Runnerダウンロード表示も消えている。ProjectはProjectSwitcherの専用Triggerだが、Runnerは設定ページのpanelHeadingとInline Styleを再利用し、見た目が一致しない。Runner部分だけの高さ制限・Scrollと外側MenuのScrollが重なる。ProjectSwitcherの外側pointerdown listenerはRunner操作を外側クリックとして扱い、Projectだけを閉じるため開閉が非対称。

CurrentUserMenuはrelease=nullでDownload欄をnullにしている。現行Control PlaneはrunnerDistributionを常にunavailableとして返す。Runner正式文書とAWOP-05-10の受入記録はVersion 0.1.0の検証済みZIPをUPLOAD_PENDINGとしており、公開Uploadは未実施。実在しない配布URLを作らず、配布情報がない場合もダウンロード欄を表示して理由を示す。配布情報がある場合は既存の検証済みdownloadUrlを使う。実Upload、Control Plane、配布物作成・署名はこのWeb修正に含めない。Coordinatorは別途既存配布物の所在を調査する。

## 修正方針

既存UIの色・サイズ・余白に合わせ、ProjectとRunnerのAccordion Triggerを揃える。Project／Runnerは独立して自身の見出しだけで開閉し、兄弟項目の操作で片方だけ閉じない。CurrentUserのMenu全体の外側クリックとEscによる閉じる操作、Standalone ProjectSwitcherの既存挙動は維持する。必要なら埋込み時だけ外側Dismissを親Menuに委ねる最小のPropsで解決する。

Runnerダウンロード欄は利用可能時にリンク、配布情報がない時に無効なダウンロードボタンと「ダウンロード情報を取得できません」等の具体的な理由を表示し、欄を黙って消さない。利用可能でないURLをAnchorに設定しない。「取得入口」は利用者に分かるダウンロード表現にする。元の対応OS・本人Runner表示は維持する。

## Write Scope

- `src/app/current-user/CurrentUserMenu.tsx`
- `src/app/project-switcher/ProjectSwitcher.tsx`
- `src/app/globals.css`
- `tests/current-user/`
- `tests/project-switcher/`
- `tests/preview/fixtures.ts`（メニュー表示確認に必要な合成状態だけ）

## 受け入れ条件

- [x] ProjectとRunnerの見出しの文字・余白・Chevronを揃え、メニュー内の二重Scrollを解消し、390pxと1440pxで横はみ出しを防ぐ
- [x] Project→Runner／Runner→Projectのどちらの操作順でも兄弟項目を勝手に閉じず、自身の再クリックで閉じる
- [x] Menu全体の外側クリック・Esc・Project移動・Logoutと、Standalone ProjectSwitcherのDismissを維持する
- [x] 有効なreleaseは実downloadUrlを表示し、release=null時もダウンロード欄と理由を表示する。未知の配布URLを捏造しない
- [x] 対象の最小限のInteraction／Render Test、型検査、変更Path Lint、差分検査が成功し、表示確認の手順と結果を返す

## Worker実行

受入済みR4の差分と既存next-env.d.tsを保持し、同じWeb Worktreeで局所修正する。Coordinatorは製品Sourceを実装しない。新規依存・Install・外部接続・Commit・Push・PR・正式Ticket／Summary変更は禁止。全体BuildはR4のSnapshotで成功済み。CSS／Menu内部の局所変更ではBuildを反復せず、今回の挙動を直接検出する対象Testを使う。既存の無関係なHome Assertion等を追加で修正しない。必要な合成Previewを用意できるなら既存Fixture／Previewを使い、実利用者のデータや秘密値を使わない。

## Coordinator中間Review

RunnerのTrigger枠だけでなく、ラベルのcolor／fontとChevronのfont-size／line-heightもProjectに揃える。既存project-switcher-label／project-switcher-chevronのStyleを狭く再利用できる。共通化目的の新規Componentや広範なCSS整理は不要。Menu内の利用可能な高さを確認し、Project一覧・Runner詳細・Logoutが単一のScrollで到達できる状態にする。

Coordinatorの実ローカルChromeではProject→Runner／Runner→Projectのキーボード開閉と、ダウンロード欄の表示を確認できた。ただし旧40vh制限を全内容へ移すと、十分な画面高さがあってもダウンロード理由／Logoutが隠れ不要なScrollになる。内容は利用可能なViewport高さの上限で制限し、40vh／固定300px差引きに依存せず、短い画面でも負の高さにならない最小のCSS調整とする。全画面設計変更は不要。

開閉の回帰確認はonClick呼出だけでは旧バグを検出できないため、既存Document Stubでpointerdown listenerの扱いも確認する。Standaloneでは外側Dismissが有効、親Menuへ委ねた埋込みでは兄弟Runner操作を閉じる対象にしないことを最小の1ケースで検証すればよい。過剰なBrowser基盤追加や全体Test反復は不要。

配布物調査で、Runner ZIP 0.1.0がローカルの永続引渡し領域に現存し、正式記録のSHA-256 `574d8ce94d3590155aedc4557574c40cba5500fa80378573f84c6d79d8489bfe`と一致した。ZIPサイズ38,027,432 bytes、Manifestはsigned=true／notarized=true。公開UploadとControl Plane配布情報の接続は未実施で、このWeb修正だけで実ダウンロード可能になったとは報告しない。

## attempt 01 Review

Report回収済み。対象17件、Typecheck、変更Path Lint、差分検査は成功。Coordinatorの実ChromeでDesktopの新Trigger配置、独立開閉、ダウンロード欄を確認済み。残りは上記の40vh制限除去と、埋込み時のpointerdown処理の局所回帰確認だけ。成功済み17件／Typecheck／Buildは繰り返さず、CSS調整とpointerdownの1ケースを確認して返却する。表示確認はCoordinatorが担当するためWorkerはPreviewを追加起動しない。製品Sourceの他の変更は不要。

## Coordinator最終受入 Evidence（2026-10-01）

- attempt-01／02 Reportを確認して回収。attempt-01の関連Interaction／Render 17件、製品Typecheck、変更Path Lintが成功。attempt-02ではTest Compileとoutside-pointerの対象1件、変更Path Lint、差分検査が成功。成功済み全体検証は反復しなかった。
- 最終6ファイルをレビューし、通常WebとWorker実行先の内容一致を確認。Pathを含む連結Snapshot SHA-256：`ec94130b93d22343644d45734246f5b8387c9fd7031c7efa2e0d2bf136fea65a`。受入済みR4と無関係な既存差分は保持した。
- 秘密値を含まない合成Previewを独立起動し、Chromeの390×844／1440×900で配置を確認。横はみ出しがなく、見出し・Chevronが揃い、DesktopではDownloadとLogoutまで表示。狭い画面は既存のMobile NavigationのScrollで到達し、項目内部の二重Scrollを追加していない。
- 実pointer操作でProject→RunnerでもProjectを維持し、Runnerを開いたままProjectを閉じて再展開してもRunnerが維持されることを確認。Menu全体のDismiss、Standaloneのlistener、利用可能／情報なしのDownload表示は関連TestとSource差分で確認した。
- PreviewのDownload URLは合成Fixtureであり、実配布のEvidenceではない。実Runner ZIPの公開UploadとControl Plane配布情報の接続は未実施。配布情報なしでは無効なDownloadボタンと理由を表示するWeb修正として受け入れる。
- Commit、Push、PR、Deployは実施していない。

## PR引渡し（2026-10-01）

Web通常PR #26（develop宛て）、Head 3f7e399。最新developのProject削除機能と統合し、Typecheck・Test Compile・関連53件・Build成功。Summaryは仕様のまとめPRへ含める。Merge／Deployは未実施。
