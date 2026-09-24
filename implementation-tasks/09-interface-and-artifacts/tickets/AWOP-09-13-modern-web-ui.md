# AWOP-09-13: Tailwind CSS／shadcn/uiによる既存Web全画面の段階的Modern UI化

- 状態：DONE
- 優先度：P1
- 見積もり：29人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14
- 依存：AWOP-09-11、AWOP-09-12（R2を含む受入済み成果）
- 所有Repository：`awop-web`

## 目的

既存Webの全画面を、Tailwind CSSと必要最小限のshadcn/ui部品を使った柔らかく明快なUIへ段階的に更新し、既存の機能・認可・状態・情報階層を保つ。

## 対象

- [x] Tailwind CSS／shadcn/uiを既存Next.js構成へ導入し、既存Console v7の色・余白・Typographyと共存する共有Token／部品を用意する
- [x] Project Navigation／Dashboardから着手し、Project一覧・Landing・Task詳細・Request承認・Human Gate・Project／Runner設定まで既存の全画面へ適用する
- [x] Loading、Empty、Error、WAITING、disabled、成功、権限別表示と解除手順を保つ
- [x] Desktop／小画面、長文、Keyboard／Focus、reduced-motionに対応する

## 対象外

- 未実装画面・新規API、擬似Data、業務規則・認可契約・DB／Runner／Protocolの変更（利用者が要求した既存Task一覧のRoute化のみ新Routeの例外）
- Prototype Runtime、外部Font／CDN、全Componentの無差別なLibrary置換
- 09-12を含む`main`への直接Mergeや既存Branchの削除

## 受け入れ条件

- [x] 既存の全画面で余白・Typography・Surface・操作部品・状態色が一貫し、Dashboardでは判断待ち→作業→システムの優先順位を保ったままConsole v7原本の視覚構成に準拠する
- [x] Project名は維持し、画面名・Menu・利用者向け文章は原則日本語にする。「タスク」はProject内で常時表示し、独立した既存Task一覧へ遷移する。不要な戻るリンク、英語パンくずとHuman Gateの大型見出しを残さない
- [x] Brandは`AWOP`と表記し、Project名を見つけやすくする。Desktop本文はSidebar右の中央へ配置し、スマホでは折りたたみNavigationから全画面へ到達できる
- [x] shadcn/ui由来の部品が実際の画面で使われ、Tailwind Utilityと既存CSSの役割が明確で、重複した視覚規則や無用な依存を残さない
- [x] 既存のRead Model、same-origin `/api/*`、認可による操作の非表示、disabled理由、Error復帰、状態遷移を退行させない
- [x] 1440pxと正確な390pxで主要状態と長い識別子を描画し、横溢れ・重要操作の欠落がなく、Keyboard Focusとreduced-motionを確認する
- [x] 追加依存、Build、Typecheck、Lint、対象render／interaction Test、統合回帰と`git diff --check`が成功する
- [x] 実際に開くトップ画面から独自の販促標語と大型Heroをなくし、既存機能に対応する画面ではConsole v7原本のNavigation・情報配置・一覧密度・視覚規則を横並びで照合する

## 検証

- [x] 各子Ticketの局所Test／Buildと実差分を確認する
- [x] 統合Snapshotで全体Check、Desktop／小画面の実Component＋実CSS描画、代表状態・Focusを確認する
- [x] 09-12成果からの差分と業務・API・認可非変更、追加依存の用途を確認する

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-13-C0](./AWOP-09-13-C0-tailwind-shadcn-foundation.md) | 3 | AWOP-09-12 | DONE |
| [AWOP-09-13-C1](./AWOP-09-13-C1-dashboard-navigation.md) | 5 | C0 | DONE |
| [AWOP-09-13-C2](./AWOP-09-13-C2-project-task-request.md) | 5 | C1 | DONE |
| [AWOP-09-13-C3](./AWOP-09-13-C3-gates-settings.md) | 5 | C1 | DONE |
| [AWOP-09-13-R1](./AWOP-09-13-R1-responsive-css-dedup.md) | 1 | C2、C3 | DONE |
| [AWOP-09-13-R2](./AWOP-09-13-R2-console-v7-shell-overview.md) | 5 | C0〜C3、R1 | DONE |
| [AWOP-09-13-R3](./AWOP-09-13-R3-console-v7-remaining-screens.md) | 4 | R2共通Shell／Token、受入はR2後 | DONE |
| [AWOP-09-13-R4](./AWOP-09-13-R4-unused-request-css.md) | 1 | R2、R3 | DONE |

同じWeb Worktreeの共有CSS／Componentを変更するC0→C1→C2の順に進める。C3はC1後に差分Scopeを再確認して開始する。親は子の受入と統合描画・回帰確認後にのみ受入する。

## Coordinator開始記録（2026-09-24）

- 利用者は既存Web全画面の段階的Modern UI化（Dashboard／Navigationから着手）を選択し、npm公開Registryからの必要Package取得、`package.json`／Lockfile／PostCSS設定／UI Source変更、固定`@awop/protocol` Git依存の解決時に限るGitHub接続を許可した。Credential・製品Dataは送信しない。
- Group BranchはSpec／Webの`coordination/awop-09-13-modern-ui`、Integration targetは各Repositoryの`main`。09-12の受入済みだが未統合のHeadから派生し、09-12の先行統合を後続PRのGateとする。既存の09-12 Branchと無関係なSpec未コミット差分は保持する。
- 対応要件は既存画面の視覚・操作品質であり、新しい業務画面やAPIの追加は含めない。

## Coordinator進捗（2026-09-24）

- C0はattempt-03 partial後に依存環境を整え、通常のTypecheck／Lint／Test 9/9／Buildを確認した。attempt-04 completed Report、Write Scope内9ファイル、既存CSS・Focus・狭幅規則の維持を照合して`DONE`へ受入し、Web Group Branchへ`aa19d08`をCommitした。
- C1〜C3を受け入れた。C2／C3の実Component＋実CSSをChromeで1440px／390px、長い識別子、Focus、reduced-motionまで確認した。C2の補助render Typecheck aliasを修正し、Web統合SnapshotでNode 24の`npm run check`が成功した。
- 親のCSS重複なし条件に対し、Dashboard系390px規則に重複宣言が残ったため、Write Scope 1ファイルのR1を追加した。R1受入後に親を最終判定する。

## Coordinator最終受入（2026-09-24）

- C0〜C3とR1のcompleted Report、実差分、Write Scope、各局所Test／Buildを確認してすべて`DONE`にした。R1は重複宣言1行のみ削除し、Project一覧／Dashboard／Task詳細を1440px／390pxで再描画して退行なしを確認した。
- Web Group Branchの統合SnapshotでNode 24の`npm run check`（Lint、Typecheck、Test 9/9、Build）と補助render Typecheckに成功した。対象render／scope TestはC1 19件、C2 41件、C3 31件の成功記録を確認した。
- 実Component＋実CSSをChromeでLanding、Project一覧、Dashboard、Task詳細、Request承認、Human Gate、Project／Runner設定の1440px／390pxに描画した。長い識別子でもDocument横溢れなし。GateのTab順はNavigation→Inbox→判断入力→コメントまで確認し、reduced-motionを有効にした。
- 09-12 Headからの変更はWebの依存／Build設定、共有UI基盤、表示CSS・Layout Class、表示Testに限られ、業務・API・認可・状態遷移の実装は変更していない。shadcn由来BadgeをDashboardで使用し、Tailwind Utilityは部品内、既存CSSは画面固有Layoutを担当する。追加Packageはその基盤に使用するものに限定した。
- 本受入はローカルGroup Branch上の実装完了であり、09-12の先行統合を前提とするPR・mainへのMergeは別工程。実認証Sessionによる手操作は未実施。

## 利用者の視覚指摘による再開（2026-09-24）

- 利用者は`AWOP Console v7.dc.html`のUIをそのまま採用する指示を再確認し、現行トップ画面の標語と画面全体の非準拠を指摘した。実Browserのトップ画面では大型Hero、独自コピー、広い空白が原本の作業用Consoleと乖離していた。前回の技術検証は有効だが視覚受入は不十分だったため、親を`IN_PROGRESS`に戻した。
- R2で原本に対応するNavigation・概要・Taskとトップ入口を是正し、R3で原本に一対一の画面がない残存画面へ共通視覚規則を適用する。原本のPrototype Runtime・疑似Data・外部Fontは製品へ持ち込まない。両Ticketの受入と実Browserでの再確認まで親は完了としない。

## Coordinator統合Snapshot構造レビュー（2026-09-24）

R2／R3の実差分と局所検証、Chromeでの原本比較・小画面操作を確認して両子Ticketを受け入れた。Node 24の統合`npm run check`はLint、Typecheck、Test 11件、Buildまで成功した。追加の業務Layer、Feature Flag、依存Packageは見つからず、API Clientの`fetch`束縛と既存Read Modelの表示変更に留まる。一方、R3後の共有CSSにはMarkupから参照されなくなった旧Request用Selectorが残る。表示を変えずに整理する[R4](./AWOP-09-13-R4-unused-request-css.md)を起票し、その受入まで親の統合Gateを保持する。

## Coordinator再検証（2026-09-24）

- R2 attempt-08／09とR3 attempt-03／04を回収した。両Ticketは部分完了で`IN_PROGRESS`を維持する。R2のtask-3詳細404はローカルFixtureがtask-1詳細だけを返すためであり、製品回帰とは判定しない。
- Webの現行統合差分で、要求バージョンのNode 24による`npm run check`（Lint、Typecheck、Test 10/10、Build）とR2対象render／Navigation Test 22件、`git diff --check`が成功した。R3の対象render Test 15件と修正後のTypecheck／Lint／Build成功はWorker Reportで確認した。
- R3のHuman Gate、Project設定、依頼の承認は本文幅をR2と同じ中央配置へ修正した。Browser操作は権限拒否または接続断で、修正後の1440px余白測定、390px長い識別子・横溢れ、reduced-motion実動作を確認できていない。v7原本HTMLもBrowser URL policyで閲覧できず、横並び視覚照合は未完了。許可されない閲覧経路への切替は行わない。

## Coordinator Chrome再確認（2026-09-24）

新規Chromeタブでは操作できた。修正後の1440pxで概要・Human Gate・Project設定・依頼の承認を実描画し、本文1040pxの左右余白が等しいことを測定した。390pxでは長いProject名を含む概要、Menu遷移、EscapeとFocus復帰、Header位置、画面上部の横溢れなしを確認した。Task一覧／詳細など残る画面の確認中にChrome接続が切れた。原本との横並び比較、長い識別子、reduced-motion実動作は未完了であり、受入チェックは維持する。

Chrome再接続後、390pxのTask一覧・詳細、長いTask ID、Human Gate、Project／Runner設定、依頼の承認も実描画し、各画面でDocumentの横溢れなしを確認した。長いIDはローカルFixtureだけに追加し、製品Data・APIは変更していない。reduced-motion実動作と原本との横並び比較は未完了であり、受入チェックは維持する。

## Coordinator原本画像確認（2026-09-24）

利用者提供のZIPに含まれる原本Console v7のPNG 12枚を確認した。概要・Task一覧・判断画面などがあり、原本`file://`タブを自動閲覧できなくても画像による視覚照合が可能になった。現行概要をChromeの実Componentと比較すると、左Navigation・色・二列配置は近いが、原本の青い「あなたの対応」領域にまとまる判断情報が現行では概要文と別行に分かれる。現行Task一覧の`TaskCard`も原本のCompactな二列行より補助情報が展開されている。差をR2へ記録し、依存・Gate・Web Group Branch・Worker空きを確認してattempt-10をDispatchした。R2／R3と親の視覚受入は保留する。

R2 attempt-10の部分成果を回収した。概要の判断情報とTask主情報の構成が原本へ近づき、対象Test 22件、Typecheck、Lint、Buildは成功した。変更後の実画面確認はWorkerのChrome接続拒否とCoordinatorの接続タイムアウトにより未完了。R2と依存するR3、親は`IN_PROGRESS`を維持する。

Chrome再接続後、attempt-10の概要・Task一覧を1440pxと390pxで実描画した。390pxの長いProject名とTask IDは横溢れせず、Task詳細への移動後のFocus・スクロール位置、MenuのEscape復帰も確認した。原本画像との比較では概要の作業欄とTask一覧に空値の補助情報が多く、行密度と情報優先順位がなお異なる。R2へ具体的な修正条件を追記し、attempt-11をDispatchした。R2受入後にR3と親の視覚・統合Gateを判定する。

## Coordinator最終統合受入（2026-09-24）

C0〜C3とR1〜R4の正式子Ticketをすべて受け入れた。R2では原本画像07／06と1440pxの現行概要・Task一覧を照合し、390pxの長いProject名・Task ID、Menu、Focus、Reduce Motionの実操作を確認した。R3ではHuman Gate、依頼承認、Project／Runner設定の共通視覚と1440px中央配置、390px横溢れなしを確認した。R4では参照のない旧Request用CSSだけを整理し、最終Chrome再描画で依頼承認と共通NavigationのDesktop／390px表示、MenuのEscape Focus復帰、`scrollWidth=clientWidth=375px`を確認した。Node 24の統合`npm run check`はR3後に通過し、R4後の最終SourceでもLint、Typecheck、Test 11件、Build、対象Navigation render Test 4件、`git diff --check`が通過した。R4はCSS削除のみで、共有Reduced Motion規則とR2で確認した実動作は維持される。追加の未使用依存・業務Layer・API契約変更はない。これにより親の対象・AC・検証を満たす。Browser確認はローカルFixtureであり、実Control Plane／認証Sessionと09-12先行統合後のPR・CI／main反映は別Gateとして残す。

Web Group Branch `coordination/awop-09-13-modern-ui`へ受入済みR2〜R4差分を`9b65aaed8726ed3e686f25922065cc2910bc7690`としてローカルCommitした。RuntimeのWeb Session Worktreeに未Commit差分はない。
