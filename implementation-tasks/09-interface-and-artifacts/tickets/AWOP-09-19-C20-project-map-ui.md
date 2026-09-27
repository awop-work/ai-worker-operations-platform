# AWOP-09-19-C20: Baseline Map・Repository Map・Impact Map画面

- 状態：DONE
- 優先度：P1
- 見積もり：5人日
- 対応要件：[08](../../../requirements/08-maps.md) 13.1〜13.10、[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.3
- 親：AWOP-09-19
- 依存：AWOP-09-19-C18、AWOP-09-19-C19、AWOP-09-19-C23、AWOP-09-19-C24、AWOP-09-19-C27
- 所有Repository：`awop-web`

## Dispatch準備

C18のBaseline解析／Draft Browser API、C19のProject Map read API、C23のProject初期解析Correlation API、C24のTaskなしDraft確定を先行させる。専用DB・外部接続は不要。Project Group Branchは`coordination/awop-09-19-ui-review-followup`。

## 目的

Project参加者がBaseline Map、Repository Map／Code Graph、Impact MapとそのVersion・Evidenceを確認し、権限のある担当者が初期解析／Draft操作を行えるようにする。

## Write Scope

- `src/app/projects/[projectId]/maps/page.tsx`
- `src/app/project-maps/`
- `src/app/projects/[projectId]/layout.tsx`
- `tests/project-maps/`

## 対象

- [x] Project NavigationからMap画面へ移動し、Baseline／Code Graph／Impact Mapを区別して確認できる
- [x] Project scopeの保存Version、Node、Relation、Evidence、解析範囲、未確認状態を表示する
- [x] 初期解析前確認に対象Repository、Branch、実行者、read-only、AI利用量を示し、Adminだけ実行できる
- [x] Baseline Draftの表示・編集・Submit・Admin Confirmを既存APIで行い、Version Conflictを説明する
- [x] Loading／Empty／Unavailable／Runner Offline／Branch未設定／Permission Deniedを表示する

## 対象外

- [x] 推測／生成したMap、Source Code全文、絶対Path、Raw Log、Runner秘密情報
- [x] C18／C19 APIに存在しない操作やMap Mutationの追加
- [x] Artifact Download／Export／Restore

## 受け入れ条件

- [x] Viewerを含むProject参加者は現在のMapを読み取れ、権限のない人は解析・Draft編集・Confirmを実行できない
- [x] Baseline初期解析はAdminの明示確認後のみ開始し、read-only／AI利用／対象Repository／Branchを開始直前に確認できる
- [x] 初回Projectの初期解析に通常Taskやブラウザ生成のTask IDを要求せず、C23のProject-scoped API Contractを使う
- [x] Offline／未設定／アクセス不可／古いVersionでは開始・更新を拒否し、解除手順または最新状態を示す
- [x] 保存されたMap内容とVersionを正確に表示し、Evidence未確認やMap未作成を空Mapと混同しない
- [x] 1440px／768px／390px、Keyboard、Chromeのアクセシビリティツリーで主要Flowを確認する
- [x] Render／Interaction Test、Typecheck、Lint、Build、`git diff --check`が通る

## 検証

- [x] Map API／Logic／Render／Interaction Test
- [x] Admin／Analyst／Member／Viewer別の操作可否とStale Versionを確認する
- [x] 1440px／768px／390pxのChrome実画面を確認する
- [x] Typecheck、Lint、Build、`git diff --check`

## 実装メモ

Map用の既存Domain/APIを再利用し、表示名は日本語中心にする。Map種別、Node種別、Version、Evidenceの意味は初見利用者向けに短く補足する。

- attempt-01のcompleted Reportは回収済みだが、Reportにcommit SHAがなく、Coordinatorの通常Web checkoutで確認できるGroup Branchにも変更Pathが存在しない。実差分をレビューできないため受入を保留し、11 Pathの実装をGroup Branchへ保持したcommit SHAと同一SnapshotのValidation Evidenceを添えて再提出する。
- attempt-02はcommit `587c6f8a81b8348c12d6e8529ec4d87a7a9ffb5f`を確認し、Web差分11 Path、Lint、Typecheck、対象Test 12/12、Build、差分checkを受領した。Coordinator Reviewで`initialAnalysisInput()`がDashboardのnull taskIdを合成IDに置換し、C18 Routeが永続Task FKを要求する不整合を確認した。またStartDialogにTab／Shift+TabのFocus循環がなく、1440px／768px／390pxのChromeおよびScreen Reader Evidenceは未提出。C20はIN_PROGRESSで維持し、C23・C24受入後にAPI接続・初回Project・Focus循環・実画面Evidenceを修正して再Reviewする。
- Coordinatorはlocal fixture PreviewをChromeで確認した。390pxではDocument横overflowはないが、Map tab stripは横スクロールし、選択Runnerの長い表示値は切れて見える。768pxではMap本文と解析サイドパネルが並列のままで、Node／Relation内の識別値と説明が細い列で過度に折り返される。Tabletで内容を読みやすく再配置し、再検証する。
- C23・C24のControl Plane修正中も、C20のWeb Scope内で独立したStartDialogのTab／Shift+Tab循環、768pxの再配置、390pxの選択値とTab表示、Keyboard／FocusのTestを先行して修正する。このattemptは部分成果として扱い、初期解析API接続と新規Projectの一連の受入はC23・C24後に確認する。
- attempt-03はcommit `90a720cbd493595abf195bb94726adf6a702378d` の9 Path、対象Test 14/14、Lint、Typecheck、Build、差分checkを確認。Coordinatorが隔離FixtureをChromeで1440px／768px／390px表示し、Document横overflowなし（client／scroll幅は1425／1425、753／753、375／375）、768pxで解析PanelとMap本文が縦配置、390pxでTab切替とRunner選択値を確認した。StartDialogのShift+Tabは閉じるからキャンセルへ、Tabはキャンセルから閉じるへ循環し、Escape後は開始ボタンへFocus復帰した。AX TreeのDialog名・Checkbox名も確認した。実Screen Readerの読み上げ、C23・C24後の新規Project実行、Draft Confirmは未確認。画面見出しの`Map`、`Baseline Map`、`Repository Map / Code Graph`、`Impact Map`、`Nodes`、`Relations`、`Evidence`など英語のままの主要用語は、親Ticketの初見利用者向け日本語表記に合わせて最終修正する。
- C27はcommit `6385249`で受入済み。依存はすべてDONEとなり、実Production CompositionでProject Admin開始からTaskなしCommand配送・Draft保存／Browser読取・Submit・再送まで専用DB Gateが通った。C20の次Attemptでは合成Task IDを除去し、C27のTaskなしAPIで新規Projectの開始・Draft編集／提出／Admin確定まで接続する。主要Map用語の日本語表記、実画面の1440px／768px／390px、Keyboard／Screen Reader、Role／Version／Offline否定系も受入条件に沿って仕上げる。
- attempt-04はC27 API接続、Taskなし開始／再開、Draft操作、Role・Version境界、日本語UIと対象Test 16件成功を報告した。ただしWeb Group BranchのHeadは`90a720c`のままで今回の10 Pathを含むcommitがなく、Coordinatorが同一Snapshotの差分をReviewできない。部分成果として回収し、Scope内commit SHAと同一SnapshotのValidationを求めてattempt-05へ戻す。Chromeの実画面・Keyboard・Screen Readerはcommit取得後にCoordinatorが確認する。
- attempt-05は10 Pathをcommit `2e75372c40a8bf4bb4aa3f76c8183a15fdad1d8d`に保存し、Typecheck・対象Lint・対象Test 16/16・Build・差分check成功を報告した。Coordinatorは同一commitの隔離PreviewをChromeで1440px／768px／390px表示し、390pxのDocument横幅`375/375`（client/scroll）、Map TabのArrowRight切替、StartDialogのラベル・モーダル属性・Shift+Tab循環・Escape後の開始ボタンへのFocus復帰、下書き操作領域の390px表示を確認した。利用者の2026-09-27の指示により実VoiceOver確認は受入項目から外し、Chromeのアクセシビリティツリーで役割・名前・状態・Focusを確認する。VoiceOver設定は確認後にオフへ戻した。
- attempt-06のcompleted Reportは同一commit `2e75372c40a8bf4bb4aa3f76c8183a15fdad1d8d`を最終成果とし、追加の製品差分はない。CoordinatorはReportを回収し、10 PathのScope、API／Role／Versionの対象Test、ChromeとKeyboardの証拠を照合した。C27の本番初期解析・Taskなし配送・Draft保存／読取・Submitは専用DB Gateで受入済み。C20のUIはmocked API境界で確認し、製品DBへ接続したブラウザ操作は親Ticketの統合確認で扱う。
