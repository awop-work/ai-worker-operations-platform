# AWOP-09-12: Console v7を参考にした既存Web画面のDesign調整

- 状態：DONE
- 優先度：P1
- 見積もり：16人日＋追補R1 5人日＋R2 2人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14
- 依存：AWOP-09-03、AWOP-09-04、AWOP-09-05、AWOP-09-11、AWOP-09-11-R1
- 所有Repository：`awop-web`

## 目的

既存のWeb画面を[AWOP Console v7 Design Reference](../../../detailed-design/ui/references/awop-console-v7/README.md)の情報階層と視覚表現に合わせ、現在の機能・認可・状態遷移を保ったまま読み取りやすく操作しやすくする。

## 対象

- [x] 既存のProject一覧、Dashboard、Task詳細、Human Gate、Request／Task Contract承認、Project／Runner設定、Landingの画面を一貫した視覚体系へ調整する
- [x] 実DataのLoading、Empty、Error、WAITING、disabled、成功状態と解除手順を維持する
- [x] Desktopと小画面で重要情報・操作を確認でき、Keyboard／Focusとreduced-motionを維持する

## 対象外

- v7にしかない「タスクの関係」「履歴」「実行環境」「リポジトリ」の新規画面・新規API・疑似Data
- `support.js.txt`やDesign Component Runtime、外部Font、独自UI Frameworkの製品導入
- Control Plane／Runner／Protocolの契約・認可・DB・Workflow変更

## 受け入れ条件

- [x] 既存画面の主要情報と操作がv7に沿った明確な優先順位で表示され、画面間の色・文字・余白・状態表現が一貫する
- [x] 利用者のプレビュー確認で指摘されたDashboardブロックの左右余白不足と硬い印象を、情報密度と操作性を保ちながら是正する
- [x] 長い実Dataと小画面で横溢れや重要操作の欠落がなく、Keyboardで操作できFocusが見える
- [x] 権限外操作の不可視性、disabled理由、Errorからの復帰、same-origin `/api/*`通信が変更前と同等である
- [x] Prototypeの固定幅・inline style・疑似Data・外部Runtimeを持ち込まない

## 検証

- [x] 子Ticketの対象render／interaction Test、Typecheck、Lint
- [x] 統合SnapshotのBuild／全体回帰とDesktop／小画面の描画確認
- [x] `git diff --check`とAPI／認可／状態遷移の差分確認

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-12-C0](./AWOP-09-12-C0-visual-foundation-request.md) | 5 | 既存Web画面・09-11-R1成果 | DONE |
| [AWOP-09-12-C1](./AWOP-09-12-C1-dashboard-task.md) | 5 | C0 | DONE |
| [AWOP-09-12-C2](./AWOP-09-12-C2-human-gates.md) | 3 | C0 | DONE |
| [AWOP-09-12-C3](./AWOP-09-12-C3-settings.md) | 3 | C0 | DONE |
| [AWOP-09-12-R1](./AWOP-09-12-R1-console-navigation-dashboard.md) | 5 | C0〜C3 | DONE |
| [AWOP-09-12-R2](./AWOP-09-12-R2-dashboard-visual-softening.md) | 2 | R1 | DONE |

C1〜C3は共有CSSをC0から変更せず、非重複の画面Scopeで実施する。親の受入は全子と統合描画・回帰確認後に行う。

## Coordinator開始記録（2026-09-23）

- Group：AWOP-09-12。Spec／WebのGroup Branchは`coordination/awop-09-12-console-v7`、Integration targetは各Repositoryの`main`。Web Baseは`05c02de`（AWOP-09-11 Web PR #10を含む）。
- 領域09、AWOP-09-11、AWOP-09-11-R1の受入を確認した。C0だけを先行して`none`／`web`でWorker-1へ割り当て、C1〜C3はC0受入後に進める。
- C0のWorker-1 attempt-01を回収し、対象2ファイルの差分、型検査・Lint・Build、Web Test 9/9、LandingのDesktop／狭幅撮影、`git diff --check`を確認して受入した。Web Group Branch Commitは`c46d5ab`。390px指定のChrome撮影は最小Window幅で切り取られたため、親の小画面統合確認で再検証する。
- C0受入後、非重複ScopeのC1／C2／C3をそれぞれWorker-1／2／3へ`none`／`web`で割り当てた。
- C1 attempt-02の全Gate件数表記とOPEN／APPROVED混在Test、C2 attempt-02の不透明なdisabled TokenとGate表示Test、C3の設定画面CSSを差分・Scope・ACに照らして受入した。Web Group Branchは`f16beb7`（C0の`c46d5ab`を含む）。
- Web統合Snapshotで`npm test` 9/9、画面別render／API／Role Test 68/68、Typecheck、Lint、Build、`git diff --check`が成功した。追加の一時FixtureをChromeで1440pxと390pxに描画し、Project一覧・Dashboard・Task・Human Gate・Request・Project／Runner設定の横溢れなし、長い識別子・名称でも390pxの`scrollWidth=390`、Tab初回Focusの3px枠を確認した。Fixture検証であり、実認証Sessionを使った手操作・実Data確認を実施した意味ではない。
- Web差分は表示Component／CSS／render Fixture・Testに限定し、API／認可／業務判定／状態遷移の実装は変更していない。`support.js.txt`、外部Font、Prototypeの疑似Data・固定幅は製品へ移植していない。

## Coordinator再確認（2026-09-24）

- Landingだけを見せたプレビューでは実装対象の視覚確認ができなかった。Dashboard／Taskの実Component＋実CSS＋Fixture描画を参照HTMLと比較したところ、領域READMEにある左Navigationと一覧中心の情報階層が欠けていた。親の視覚ACを未充足へ戻し、[R1](./AWOP-09-12-R1-console-navigation-dashboard.md)で是正する。C0〜C3の既存機能・回帰Evidenceは維持する。

## Coordinator最終統合確認（2026-09-24）

- R1のattempt-04 completed Reportを回収し、対象9ファイルがWrite Scope内であること、Project Navigationの実在Route・現在地、Dashboardの判断待ち→作業→システムの順、既存Read Modelと状態・操作、same-origin API／認可境界の非変更を差分とTestで確認して受入した。
- C0〜C3の既存画面は前回統合Snapshotで画面別Test 68件とDesktop／小画面描画を確認済み。R1差分に対応するrender Test 19件とDashboard状態・API Test 21件、Typecheck、対象Lint、Build、`git diff --check`は成功。R1最終差分を含むWeb worktreeで`npm test` 9件も成功した。
- Dashboardの実Component＋実CSSをChromeで1440px／正確な390px viewportに描画し、v7参照HTMLと情報階層を照合した。長いProject ID／名称／Task名でも390pxの横溢れはなく、Tabで2本のskip linkとNavigationへ到達しFocus表示を確認した。reduced-motionも有効。実認証Sessionを使った手操作・実Data確認を行った意味ではない。

## Coordinator追加Refinement（2026-09-24）

- 利用者がDashboardプレビューで各ブロックのX軸余白不足と硬い印象を確認したため、[R2](./AWOP-09-12-R2-dashboard-visual-softening.md)を追加し、親を`IN_PROGRESS`に戻した。R1までの機能・回帰Evidenceは維持する。R2のDesktop／小画面描画とプレビュー更新後に親の視覚ACを再判定する。

## Coordinator R2統合確認（2026-09-24）

- R2 attempt-02のcompleted Report、CSS 2ファイルだけの差分、`git diff --check`を確認して受入した。WorkerのTypecheck／Lint／Build、CoordinatorのWeb `npm test` 9件とNavigation／Dashboard render Test 19件が成功した。既存の認可・Data・状態・操作の実装は変更していない。
- Dashboard実Component＋実CSSをChromeで1440px／正確な390pxに描画し、通常・長文・Task詳細の代表状態、Tab Focus、reduced-motion、390pxの横溢れなしを確認した。R1よりブロック内側の左右余白と面の区切りが明確になり、判断待ち→作業→システムの階層を維持している。読み取り専用プレビューも同じURLへ更新した。実認証Sessionでの操作確認ではない。
