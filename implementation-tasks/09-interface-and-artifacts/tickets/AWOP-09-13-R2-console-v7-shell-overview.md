# AWOP-09-13-R2: Console v7原本準拠のNavigation・概要・Task画面

- 状態：DONE
- 優先度：P1
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2
- 親チケット：AWOP-09-13
- 依存：AWOP-09-13-C0〜C3、R1
- 所有Repository：`awop-web`

## Write Scope

- `src/app/page.tsx`
- `src/app/globals.css`
- `src/app/projects/[projectId]/layout.tsx`
- `src/app/projects/[projectId]/tasks/page.tsx`（既存Task Read Modelによる一覧Routeのみ）
- `src/app/project-dashboard/project-dashboard.tsx`（表示構造のみ）
- `src/app/project-dashboard/project-dashboard.module.css`
- `tests/project-dashboard/`（表示・Navigation Testのみ）
- `tests/console-navigation/`（表示・Navigation Testのみ）
- `src/browser/api-client.ts`（既存`fetch`呼出しの`this`束縛修正のみ）
- `tests/api-client.test.ts`（実Browser相当の`fetch`束縛回帰のみ）

## 目的

現行Webの独自解釈をやめ、`detailed-design/ui/references/awop-console-v7/AWOP Console v7.dc.html`の既存機能に対応するNavigation・概要・TaskのUIを、実Componentで原本にできる限り忠実に再現する。

## 対象

- [x] v7の216px左Navigation、Project Context、選択行、控えめな中立色、3px角、Compactな行と操作、見出しScaleを基準にProject Layoutを作り直す
- [x] 概要はv7の「あなたの対応」→「現在の作業／システム」の順と、一覧中心の密度・二列配置を再現する。既存Read Modelの情報と操作は残す
- [x] 既存Task一覧・詳細をv7の行、状態、Detailの視覚構成へ寄せる。Prototypeだけの画面・情報は増やさない
- [x] v7に存在しない独自Landingの巨大な標語「依頼から、確かな実行へ。」と販促Heroをやめ、Projectへ進む実用的な入口にする
- [x] Desktopの原本準拠を優先しつつ、390pxではNavigationと本文を再配置して操作と情報を保つ
- [x] Project名はDataのまま維持し、利用者向けの文章・画面名・Navigation項目は原則日本語にする。Task項目は全Project画面で表示し、概要内アンカーでなく独立したTask一覧画面へ遷移させる。Task一覧は既存Read Modelと既存詳細への導線を再利用する
- [x] Task詳細の「← Dashboard」など、Project Navigationで代替できる戻るリンクを除く
- [x] Brand表示は正式名`AWOP`のみとし、装飾の末尾`/`を外す。Project Contextには既存APIから得られるProject名を優先して示し、未取得時は識別子を安全に表示する
- [x] DesktopではSidebarを保ったまま本文の最大幅を利用可能領域の中央へ置く。スマホでは常時展開の二列Menuをやめ、Projectを識別しやすいHeaderと折りたためるNavigationにする

## 対象外

- v7 PrototypeだけのRoute／機能、疑似Data、Prototype Runtime、外部Font／CDN（利用者が要求した既存Task一覧のRoute化だけを例外とする）
- Control Plane API契約、認可、業務規則、Read Model、状態遷移、Control Plane／Runner／Protocolの変更（既存Browser API Clientの`fetch`束縛修正のみ対象）
- Human Gate・Request・設定画面の個別調整（R3）

## 受け入れ条件

- [x] 1440pxで原本のNavigation／概要／Task画面と現行実Componentを横並びで比べ、左Nav、情報順、行密度、余白、色、角、Typographyに独自の大型Hero・Card縦積み・余計な装飾が残らない
- [x] `/`に標語と巨大な販促Heroがなく、Projectへ進む導線が明確。v7にない新機能や架空Dataを作らない
- [x] 既存のTask、Human Gate、Runner、Map、状態、disabled理由、Error復帰、権限別表示、same-origin `/api/*`を退行させない
- [x] Browser API ClientのGET／POSTがブラウザの`fetch`を正しい受け手で呼び、実画面のDashboardが成功応答を表示する。API契約・認可境界は変更しない
- [x] 390pxと長い名称／識別子で横溢れ・操作欠落がなく、Keyboard Focusとreduced-motionを維持する
- [x] Project Navigationの「タスク」を概要・詳細・承認・設定でクリックすると`/projects/[projectId]/tasks`へ遷移し、既存のTask一覧が表示される。Task一覧／詳細で選択状態が正しく、概要へもNavigationで移動できる。同じ概要内の`#task-list`への移動だけを遷移成功とみなさない
- [x] Project名・識別子は改変せず、既存画面の利用者向け文章とMenuが日本語で読める。技術的な状態CodeやAPI値は表示上の説明と混同しない
- [x] Desktopの概要・Task一覧・Task詳細の本文がSidebar右側の領域で中央揃えとなり、左右余白が均衡する。Project名が長くてもNavや本文を押し出さない
- [x] 390pxでBrand`AWOP`、現在のProject名（取得できなければID）、三本線など視覚的に分かるMenu開閉操作が最初に読み取れ、開いたMenuからProject一覧・概要・Task・承認・設定へ移動できる。閉じた状態で本文がNavに圧迫されず、開閉・選択後のClose・Escape・Focus・44px程度のTouch操作・reduced-motion・横溢れなしを確認する
- [x] スマホでMenuから別画面へ移動してもProject名を含むHeaderが画面外へ押し出されず、Focusは移動先の本文へ適切に移る。Focus復帰とスクロール位置を両立する

## 検証

- [x] 対象render／Navigation／Role／状態Test、Typecheck、対象Lint、Build、`git diff --check`
- [x] 実Component＋実CSSを1440px／390pxで描画し、原本の該当画面と並べた視覚差分をCoordinatorへ報告する
- [x] Coordinatorが実差分・機能回帰・視覚差分を確認し、ローカルBrowserで再表示する
- [x] 実Browserで概要から「タスク」をクリックし、URL・見出し・一覧・現在地が変わることを確認する。承認・設定・Task詳細からも同じ一覧へ遷移することを操作で確認する
- [x] 実Browserの1440pxと390pxでSidebar／折りたたみMenu、Project名の長文、本文中央配置を確認し、Menu開閉と画面遷移を実際に操作する

## 利用者による再指摘（2026-09-24）

attempt-04はMenu内のTask項目と概要内`#task-list`のFocusを確認したが、Task画面への遷移を検証していなかった。CoordinatorがローカルBrowserで確認すると、承認画面からは概要内アンカーへ移るものの、概要で同じ項目を押してもURLと表示は変わらなかった。利用者が求めるMenu遷移を満たしていないため、本Ticketを継続する。新Routeは既存Task Read Modelの一覧表示に限定し、API・権限・業務機能を増やさない。

## 利用者によるLayout再指摘（2026-09-24）

表示名は`AWOP`であり、現在の`AWOP/`の`/`は装飾だが誤解を招くため削除する。デスクトップの本文CSSは幅制限後に`margin: 0`で左へ寄っており、スマホの共通Navigationは二列で常時展開されている。利用者の要望に従い、共通LayoutとR2所有の画面CSSで中央配置・Project Context・折りたたみMenuを整える。`impeccable-lite`のOperate画面方針に沿って、スマホでは構造を組み替え、現在地と操作を先に読めるようにする。attempt-05は追加条件の前に開始し、Task一覧Routeまで実装したがBrand／折りたたみMenu／中央配置は未実装だったため、同Ticketを継続する。

attempt-06回収後、CoordinatorがローカルBrowserの390pxでBrand`AWOP`、Project名、Menu開閉、Task画面への遷移、EscapeでのCloseとFocus復帰を確認した。Desktop 1440pxではSidebar右領域の本文1040pxに対し左右余白が各84.5pxで中央配置されていた。390pxのTask画面にMenuから移動すると、本文へFocusする副作用で`scrollY=90`となりProject Header上端が`-90px`へ消える。Projectを見やすくするという条件には不足するため同Ticketで修正する。Menuは現状文字のみで、利用者の想定するハンバーガー操作の視覚手掛かりも追加する。表示Dataはローカルプレビューのサンプルであり実Control Plane接続の証拠ではない。

## Coordinator実Browser確認（2026-09-24）

ローカル限定のプレビューAPIから`/api/projects/project-1/dashboard`が200を返し、既存Parserでも4件のTaskを正常に読めた。しかしChromeのDashboardは即座にError表示へ戻り、再読み込みでもHTTP要求を発行しない。Browser内でReactのError状態を確認すると、`fetch`呼出しが`Illegal invocation`で失敗していた。`BrowserApiClient`が`globalThis.fetch`を未束縛で保持する既存実装が原因と確認したため、本Ticketのsame-origin API・実Browser受入に必要な最小修正として共通Clientと回帰TestだけWrite Scopeへ追加する。プレビューDataは製品・DBへ追加しない。

attempt-03回収後、Webの`fetch`束縛差分を確認した。ブラウザに一時補正を入れていない新規Chromeタブで、同じローカルプレビューAPIからProject名、Task 4件、Human Gate 1件、Runner 1件が表示された。390px指定ではNavigation再配置と画面上部のTask表示を確認し、Document幅はViewport内（`scrollWidth`／`clientWidth`とも375px、Scrollbarを除く）だった。下部の長文・Task詳細、原本との横並び視覚比較は未確認であり、実Control Plane・認証SessionのEvidenceとも区別する。

## Coordinator再検証（2026-09-24）

attempt-08では1440pxのProject選択、概要、Task一覧、task-1詳細、承認・設定からTask一覧への遷移と本文FocusをWorkerが確認した。Node 22でTypecheck、対象47件のTest、Lint、Buildが成功した。attempt-09は製品Sourceを変更せず、Browser操作の権限拒否により390pxの追加確認ができなかった。Coordinatorによる以前の390px確認はMenu開閉、Task遷移、EscapeとFocus復帰、画面上部の横溢れなしまでであり、長い識別子・下部内容・reduced-motion実動作を含む全条件の証拠ではない。v7原本はBrowser URL policyで閲覧を拒否されたため、横並び視覚照合も未完了。task-3詳細の404はローカルFixtureがtask-1詳細だけを提供することによる。Ticketは`IN_PROGRESS`を維持する。

## Coordinator Chrome再確認（2026-09-24）

新規ChromeタブとローカルFixtureで、1440pxの概要を再描画した。Sidebarは216px、本文は1040pxで右側領域の左右余白は各92px、Document幅はViewport内だった。390pxではProject名を含むHeader、三本線Menu、概要のTask行まで描画し、`scrollWidth`と`clientWidth`はともに375px。依頼の承認からMenuの「概要」を選ぶとMenuが閉じ、Focusは`project-content`へ移り、`scrollY=0`でHeader上端は0pxだった。MenuをEscapeで閉じるとFocusはMenuボタンへ戻った。続くTask一覧操作中にChrome接続が切れたため、390pxのTask一覧／詳細と長い識別子、reduced-motion実動作は未確認。原本との横並び比較も未完了のままにする。

Chrome再接続後、390pxで概要MenuからTask一覧へ遷移し、task-1詳細を開いた。いずれも`scrollWidth`と`clientWidth`は375px、遷移後のFocusは`project-content`、`scrollY=0`でHeaderが画面上端に残った。ローカルFixtureにのみ長いTask IDを追加し、一覧と詳細で折返しと横溢れなしを実画面で確認した。製品Source／APIは変更していない。reduced-motion実動作と原本との横並び比較は引き続き未確認。

## Coordinator起票（2026-09-24）

利用者はv7のUIを「そのまま採用」と明示した。従来の09-12／09-13成果は配色や余白の参考扱いに留まり、独自のLanding標語・大きなCard・情報密度が原本と乖離したため視覚受入を撤回する。既存Group Branch `coordination/awop-09-13-modern-ui`を継続し、Web `main`への統合は別Gateとする。外部Fontなど原本の非製品要素は持ち込まない。

## Coordinator原本画像照合（2026-09-24）

利用者提供の`アーカイブ.zip`にある原本Console v7の概要（画像07）とTask一覧（画像06）を確認した。原本の概要は「あなたの対応」の青い領域内に判断の見出し・説明・補足・操作をまとめ、その下に「現在の作業／システム」を二列で置く。現行実Componentは左Navigation、中立色、見出しと二列配置は近いが、青い領域は件数だけを示し、判断の見出し・種類・状態・担当を別行に分割している。判断に必要な情報を一つの領域で読める原本の優先順位と異なる。原本Task一覧は一行に名称・依頼者・IDと状態・説明を並べるCompactな二列行だが、現行の`TaskCard`は状態BadgeとIDを上に置き、内部工程・担当・Group・Queue・依存を各行に展開するため一覧密度が大きく下がる。原本にない情報を削除せず、利用可能なRead Modelだけで主情報を先に読める行構成へ再整理する。状態による絞り込み等は実Dataと既存機能の範囲で判断し、Prototype固有の状態や架空Dataを追加しない。後続の利用者要望であるDesktop本文中央配置は維持する。Chromeの現行概要を実描画して比較したが、Task一覧への遷移中にBrowser接続が切れたため、一覧の実描画比較はSource構造と再描画で続ける。Ticketは`IN_PROGRESS`のまま修正する。

attempt-10を回収した。判断待ちの先頭Gateについて見出し・名称・種類・状態・担当・件数を青い領域内へ移し、残りのGateだけを別行にした。Task行は名称を先頭にし、状態・IDと内部工程等を二列のCompactな主情報へ再配置し、依存・競合・WAITING・操作理由は補足として保持した。差分はWrite Scope内で、Typecheck、対象render／Navigation Test 22件、Lint、Build、`git diff --check`が成功した。WorkerのChrome接続は拒否され、Coordinatorの再接続もタイムアウトしたため、変更後の実描画と原本画像の横並び照合は未完了。390pxやreduced-motionの前回実Browser確認は変更前のSnapshotであり、このattemptの受入根拠へ流用しない。Ticketは`IN_PROGRESS`を維持する。

CoordinatorがChromeへ再接続し、attempt-10の実画面を1440px／390pxで確認した。概要とTask一覧の主情報は前attemptより読みやすく、390pxの長いProject名・Task IDでもDocument幅とClient幅が375pxで一致した。Task一覧から長いIDの詳細へ遷移するとURL・本文が変わり、Focusは`project-content`、`scrollY=0`でHeaderが残った。MenuはEscapeで閉じ、FocusがMenuボタンへ戻った。原本画像07／06との照合ではなお視覚差が残る。概要の「現在の作業」は原本の状態別件数＋簡潔なTask名の行に対し、現行は詳細メタデータ付きの個別Taskを並べ、二列の左側が長くなる。Task一覧も原本の名称・依頼者・ID／状態・説明という簡潔な二列行に対し、各行で「依存 なし」や未設定Group・順番を常時展開して行高を増やしている。次attemptでは概要を既存`displayState`による状態群の件数と代表Task名を軸にし、Task一覧へ進める導線と個別Taskへの到達性を残す。Task一覧の主行はTask名・ID・担当と状態・必要な理由を優先し、値がない補助項目を毎行展開しない。実Dataにある競合・待機・disabled理由は消さず、詳細か必要時の一覧行で読めるようにする。青い判断領域は可能ならGate固有のTitleを見出しにし、一般的な判断待ち説明を補助へ移す。Prototype固有の状態や架空Dataは追加しない。Desktop本文中央配置と390pxの折返し・Focusを維持する。reduced-motion実動作は未確認で、Ticketは`IN_PROGRESS`。

`requirements/09-interface-and-artifacts.md` 14.2はDashboard自身に内部工程、担当、Group／依存、Queue、競合・disabled理由などの表示を要求する。上記の状態別要約はこれらの非空情報へのDashboard内の到達性を残す範囲に限定する。Task一覧／詳細への移動だけでDashboardの表示要件を代替しない。必要ならCompactな初期行から開ける詳細を用い、Keyboard／Focusを保つ。値のない補助項目は初期一覧行で繰り返さない。

同節の「Taskの一覧」は各状態群の先頭Taskだけでは満たさない。Dashboard内から全Taskを識別・選択でき、各Taskの非空の判断情報を確認できる構成を条件とする。状態別件数を追加する場合も、この一覧を失わせない。

## Coordinator attempt-11受入差戻しとMenu文言（2026-09-24）

attempt-11を`partial`で回収した。原本に近い状態別件数とGate固有の見出し、空値補助行の省略は確認した。一方、Dashboardの`TaskStateSummary`は各状態群の先頭Taskだけを表示し、同じ状態に属する他のTaskをDashboardから識別・選択できない。内部工程、担当、Group／依存、Queue、競合・disabled理由などもDashboardから消えており、要件14.2と本TicketのRead Model維持条件を満たさない。次attemptでは状態別件数を保つ場合でも全Taskへの個別導線と各Taskの非空の判断情報をDashboard内へ戻し、必要に応じてKeyboardで開けるCompactな詳細を使う。Task一覧は先行attemptの密度改善を維持する。

利用者はスマホのハンバーガーアイコン横に見える「メニュー」「閉じる」を不要とした。`project-nav-toggle`はアイコンだけの表示にし、視覚的な開閉状態、44px程度の押下領域、`aria-label`・`aria-expanded`、EscapeとFocus復帰を保つ。表示文字だけを外し、読み上げ用の名前は残す。既存のDesktop Navigationと390px Headerを押し出さない。

## Coordinator attempt-12実画面確認（2026-09-24）

attempt-12を`partial`で回収した。Dashboardは全4件のTaskへ個別に遷移でき、各行の`判断情報`から非空の判断Dataを開ける。390pxのChromeではアイコンだけのMenuが44pxで表示され、開閉、Escape後のFocus復帰、Task一覧・詳細への遷移、遷移後の本文Focusと`scrollY=0`、長いProject名・Task IDでも横溢れがないことを確認した。1440pxのTask一覧はCompactな行表示を保つ。一方、1440pxの概要では長いTask IDが狭い列内で十数行に折り返され、「現在の作業」の左列が不自然に長くなる。原本画像07の一覧密度に対し視覚受入は未達である。全Taskの到達性と非空情報へのDashboard内のアクセスを保ちつつ、長い識別子の表示高を抑え、通常のTask名も読める幅へ調整する。長い値の全文はTask詳細または明示的な操作で読めるようにし、390pxの横溢れなしを維持する。Workerの実Browser確認と宣言Toolchain（Node 24／npm 11）での検証は未完了のため、Ticketは`IN_PROGRESS`とする。

## Coordinator attempt-13検証（2026-09-24）

attempt-13を`partial`で回収した。DashboardのTask IDを一行で省略し、`code`の`title`とTask詳細に全文を残すCSS差分を確認した。1440pxの実画面では長いIDによる十数行の伸長が解消し、現在の作業とシステムが原本画像07に近い二列密度で収まる。390pxでは長いProject名・Task IDを含む概要と詳細で`scrollWidth=clientWidth=375px`、アイコンだけのMenuと44px操作領域、全Taskの個別導線、`summary`のEnter操作による判断情報展開を確認した。長いIDのTask詳細では全文を表示し、詳細のMenuからTask一覧へ移るとURL・見出し・一覧が変わり、Focusは`project-content`、`scrollY=0`だった。Node v24.18.0／npm 11.16.0でWebの`npm run check`（Lint、Typecheck、Test 10件、Build）と対象render／Navigation Test 28件、`git diff --check`が成功した。reduced-motionのブラウザEmulationは権限審査で許可されず、全要素のスクロール・Transition・Animationを短縮／無効化する既存の`prefers-reduced-motion`規則をSourceで確認した。実認証Sessionと実Control Plane接続の確認ではなく、ローカルFixtureによる表示確認である。Workerの`partial` Outcomeのため受入は行わず、既存Evidenceを入力に最終Reportを取り直す。

attempt-14／15は製品差分なしで回収した。Node 24／npm 11のTypecheck、対象28件、Lint、Buildと差分Checkは成功し、WorkerもCoordinatorの1440px／390px実画面Evidenceを区別して確認した。残る未確認は390pxでReduce Motionを有効にした実動作である。ブラウザEmulation操作は自動承認で拒否された。macOSの視差効果設定を一時的に変更・復元する方法について利用者へ許可を依頼中であり、返答前に設定は変更しない。Ticketは`IN_PROGRESS`、Runtime Outcomeは`partial`のまま維持する。

## Coordinator Reduced Motion実画面確認（2026-09-24）

利用者の許可を得て、macOSアクセシビリティの「視差効果を減らす」が元はオフであることを確認し、一時的にオンにした。Chromeの390pxローカルプレビューでは`matchMedia('(prefers-reduced-motion: reduce)').matches=true`、Menu iconのComputed Transition Durationは`0.00001s`となった。長いProject名を含む概要でMenu開閉、Escape後のMenuボタンへのFocus復帰、MenuからTask一覧への遷移を操作し、遷移後はMenuが閉じ、`project-content`にFocus、`scrollY=0`だった。長いTask IDの詳細へ進み、一覧・詳細とも`scrollWidth=clientWidth=375px`、詳細ではID全文が読めた。確認後にmacOS設定を元のオフへ戻し、Chromeの一時ViewportもResetした。ローカルプレビューServerを停止し、Next.jsが生成した設定Fileを復元した。これでReduced Motionの実動作を含むR2固有のBrowser確認が揃った。Runtimeの直近Outcomeは`partial`なので、最新EvidenceをWorkerへ渡して完了Reportを再取得してから受入を判定する。

## Coordinator 1440px原本照合（2026-09-24）

attempt-16を`partial`で回収した。利用者提供の原本画像07（概要）・06（Task一覧）を同時に参照し、Chromeで現行実Componentを1440×900pxにして概要・Task一覧を再描画した。原本画像自体は1296×900pxで、Prototype固有の黒い操作Barを含む。現行のSidebarは216pxで、Project Context、選択行、中立色と細い区切り、Compactな文字Scale・角を維持した。概要は「あなたの対応」の青い判断領域の後に「現在の作業／システム」の二列が続き、現在の作業は状態別件数と全4件のTask導線を原本に近い行密度で表示する。Task一覧は名称・状態・ID・担当を一行単位の二列で並べ、長い識別子でも列やPage幅を押し出さない。独自の大型Hero・Card縦積み・余計な装飾は見当たらない。本文の開始位置と左右余白は原本と異なるが、利用者が後から要求したSidebar右領域での中央配置による。原本の状態Filterと詳細説明はPrototypeの8件のDataに基づき、現行のローカルFixtureは4件とも同じ状態・担当未割当で説明値を持たないため、文言や状態分布の同一性は判定対象にしない。判断領域の操作は原本の塗りつぶしボタンと異なる輪郭ボタンだが、領域内で明確に識別できる。視覚構成・情報順・密度についてR2の原本比較条件を満たすと判断した。これはローカルFixtureでの描画Evidenceであり、実Control Plane・認証Sessionの確認ではない。Runtime Outcomeはまだ`partial`のため、Workerへこの比較結果を引き継いで最終Reportを取得する。

## Coordinator受入（2026-09-24）

attempt-17を`completed`で回収した。製品差分はattempt-16から変わらず、R2所有FileのNavigation・Dashboard・Task一覧／詳細・Browser API Client修正と対象Testを確認した。Node 24でのTypecheck、対象render／Navigation／API Client Test、Lint、Build、差分Checkは成功済みで、同一Snapshotの重複実行はしない。Chromeの1440px原本照合、390pxの長文・Focus・遷移・Reduce Motion実動作は上記Evidenceに記録済み。R2の対象・AC・検証Checkを満たしたと判断し受け入れる。Browser確認はローカルFixtureによるもので、実Control Plane／認証Sessionと統合PRの回帰確認は後続Gateに残す。並行するR3の生成FileはR2の製品差分に含めない。
