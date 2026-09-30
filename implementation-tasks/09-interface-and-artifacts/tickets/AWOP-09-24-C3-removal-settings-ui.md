# AWOP-09-24-C3: Project設定の削除操作と確認モーダル

- 状態：DONE
- 見積もり：3人日
- 親：AWOP-09-24
- 所有Repository：awop-web
- 依存：AWOP-09-24-C0、C1、C2（Server接続前はUI状態と注入APIで先行する）

- 優先度：P1
- 対応要件：2026-09-30の利用者依頼、requirements/02-project-access.md §4.3／4.5、requirements/09-interface-and-artifacts.md Project設定

## 目的

管理者が対象を確認してProject／参加者削除へ進める画面を作る。

## Write Scope

- `src/app/project-settings/`
- `tests/project-settings/`
- `tests/preview/fixtures.ts`（削除UIの確認Dataだけ）

## 受け入れ条件

- [x] 管理者のProject設定末尾に赤色のProject削除操作を設置する
- [x] 最初のモーダルでProject名と削除意思の確認を表示し、次のモーダルでProject名の完全一致を求める
- [x] 不一致・空欄では最終削除ボタンを無効にし、Enterで最初の確認を飛ばさない
- [x] 参加者一覧に管理者用の削除ボタンを設置し、対象の表示名を含む確認モーダルを表示する
- [x] 管理者以外に操作を表示せず、最後の管理者の削除拒否を安全な文言で表示する
- [x] 開閉・前段へ戻る・Esc・focus trap／復帰・狭い画面を確認する
- [x] API未接続・失敗・処理中では削除成功と表示せず、Project切替時に古い対象へ送信しない
- [x] 正式API接続後は削除結果を一覧と選択Projectへ反映する

## 検証

- [x] 対象Interaction Test、型検査、対象Lint、diff check
- [x] 実Browserで2段階確認と名前照合、参加者削除を確認

## Coordinator Handoff

### attempt-02 Review

Reportをpartialで回収。日本語化、不要な実装説明の削除、切替時リセット、型検査・対象19 Test・Build・diff check成功を確認。正式API接続と実Browser確認は未完了。C0は読取Snapshotを含め受入済み（14ae475、配布実体はC0 Ticket記載）。C1／C2のAPI経路確定後に正式契約を接続し、Project VersionとMembership VersionをServerの現在値から渡す。削除完了後は削除したProjectの表示を続けない。Project切替がA→B→Aの場合も古い非同期結果を採用しないことを最終接続時に確認する。これは既存の古い応答無視の確認であり、新機能追加ではない。

Coordinator指定の専用Worktree Coordinator指定のローカル引渡し先、Branch coordination/awop-09-23-project-removal、比較基準96edca6で実装する。通常Runtime Worktreeへ製品変更をしない。node_modulesは既存ローカル依存を利用し、新しいLibrary・外部接続を追加しない。スクショ3枚（2026-09-30 20.44.10／20.44.34／20.44.56）はsettings button→確認→名前入力の構造を参照し、文言は日本語、色・幅は現在のAWOPに合わせる。GitHub用のstar／watcherなど無関係情報を加えない。補助説明を増やさず、削除対象・復元可否など判断に必要な情報だけを示す。C0／C1／C2未受入のためAPI接続は未確認としてpartialに留め、偽の削除成功・Preview配列から削除するだけで完了にしない。最初はUI状態とAPI注入口を整え、公開API形状を独自確定しない。Project削除方針はAWOP内Data／保存ファイルだけを復元不可に削除し、実行中Task／未完了Git操作があれば拒否する形で確定。本人脱退は実装しない。中央ui-ux-pro-max／awop-react-quality／choose-effective-testsと実行先awop-web-uiを該当範囲で使う。

## Coordinator Review（attempt 1）

Host固定の標準実行先で作成された5 Pathを回収し、専用Group Worktreeへ保全した。2段階確認・完全一致・参加者確認は実装され、正式API未接続と実Browser未確認のためpartialを維持する。次回はHost指定の実行先を使用し、Coordinatorが専用Groupへの差分を同期する。画面のProject表記は「プロジェクト」へ揃え、「削除成功とは扱っていません」「現在の認可結果」「管理対象」など実装説明を表示しない。未接続状態はAPI接続前の短いエラーに限定し、最終接続後は通常の処理中／拒否／失敗だけを示す。最終段階への戻り操作とProject切替時の入力・busy状態リセットを確認する。名前照合はClientだけで確定せずC0／C2の正式契約へ接続する。

## 改番履歴

利用者指定によりAWOP-09-23からAWOP-09-24へ改番。旧番号のWorker attempt／Report／Summaryは監査記録として保持し、同じ成果を引き継ぐ。既存Group Branch・Test Path・ローカル配布実体の名称は履歴として維持する。


## Coordinator Handoff（C1受入後）

C0／C1受入済み。参加者Snapshot GET /api/projects/:projectId/members/removal-snapshots と削除 DELETE /api/projects/:projectId/members を正式C0入力／結果へ接続する。C2は並行実装中でProject削除APIは未確定、その部分は画面状態と契約配線を先行しMethod／Path待ちを示す。既存5 Pathの成果を継承し、参加者削除成功／拒否／再送、Project切替generationによる古い応答無視（A→B→Aを含む）、失敗時入力維持をまとめて仕上げる。Project削除後は既存参加Project導線へ遷移する。架空APIやPreview配列だけの削除を成功扱いにしない。既存全体Testを反復せず変更境界を確認する。C0永続artifactのchecksumは確認済み、絶対Path依存をCommitしない。


## Coordinator Review（24 attempt 01）

6 Pathの差分を確認しpartialで回収、専用Groupへ保全。C0正式入力／結果を使う参加者Snapshot GET／DELETE接続、Project切替generationによるA→B→A応答無視を確認。artifact-mapped型検査、局所API／render31件、scoped lintとdiff check成功を確認。通常Protocol依存はC0契約未収録のため通常typecheck／build未成立。ローカルConsumer artifact接続で検証し、絶対Path依存をCommitしない。C2 Project削除API確定後に本番配線と通常Build・実画面操作をまとめて確認する。現時点でProject削除の実成功・親完了とは扱わない。


## Coordinator Handoff（C2初回API確定）

C2はGET／DELETE /api/projects/:projectIdとして正式C0 Project削除Snapshot／Request／Resultへ配線済み。Serverは実DB修正中で未受入だがMethod／Path／契約を使ってWebのProject削除を接続できる。C1参加者削除と既存UI成果を保護し、Project名／VersionはGETから取得してServer再照合へ渡す。処理中／名前不一致／古い状態／busy／削除失敗／成功後遷移を接続し、C2未受入を成功扱いにしない。C0永続tarballをchecksum照合してローカルnode_modulesへ使い、通常typecheck／buildを成立させる。package.json／lockfileに絶対Pathやfile依存を残さず、GitHub公開はしない。追加のダミー契約や広範囲UI変更はしない。


## Coordinator Review（24 attempt 02）

6 Pathを確認しpartialで回収。GET／DELETE /api/projects/:projectIdのSnapshot／正式Request／Result接続、busy／拒否／失敗の成功禁止と削除後遷移を確認し専用Groupへ保全。C0 artifactのchecksum照合後、既存WebローカルProtocol依存を保全して配布実体で更新（package／lock差分なし、外部接続なし）。通常型検査・Test compile成功、対象API／render34/34成功、fail／skip 0。初回Buildは古いWebpack cache由来のexport警告があったためcacheを保全して再Buildし、Compiled successfully・通常Build成功、警告なし。C2 Server DB Gate修正と実Browserの最終操作確認は未完了、これが揃うまでIN_PROGRESSを維持する。
## Coordinator Handoff（最終操作確認）

C2のHost実DBは対象Data／本体削除・実行中拒否・復元再試行の3件成功、同時削除の成功件数も1件で敗者の競合理由分類だけWorker-1が修正中。GET／DELETE契約は変更なし。C3は並行して残る実Chrome操作確認を終える。先の通常型検査・34 Test・警告なしBuild Evidenceを継承し、同じSnapshotの全体検証を繰り返さない。C0配布実体checksumを再確認済み。

Host標準Web worktreeの現在の6 Pathを保護し、既存のPreview／ローカル起動手順で2段階確認、名前不一致・一致によるボタン可否、前段へ戻る、Esc、focus trapと復帰、狭い画面、参加者確認、Project切替を実Chromeで確認する。操作にはcua_replのみ使用し、外部サービス・実Credential・新Libraryを追加しない。Previewの配列削除を実API成功として扱わない。実Project／参加者の不可逆削除はBrowserで実行せず、確認モーダルまで進めて取消す。書込API自体のEvidenceはC1／C2の専用DBと既存API Testへ対応付ける。未解決箇所を準備段階で返さず、Scope内のUI不整合は修正と対象再確認までまとめて完了する。C2最終受入待ちだけの場合は、それを明示し実Chrome Evidenceを提出する。
## Coordinator実Chrome確認（attempt 03後）

6 Pathを確認しpartialでcollect。Hostから既存Previewをwebpack／pollingで127.0.0.1:4173に起動し、Chromeで管理者設定を実操作できた。Project確認→名前入力、不一致・空欄disabled／完全一致enabled、Shift+Tabでdialog内循環、Escで閉じopenerへ復帰、参加者Ren Ito確認とEsc復帰、最後の管理者Aki Satoの削除disabledを確認。不可逆削除はBrowserで実行していない。Server C0／C1／C2は受入済み、C2 DB4/4・C1 DB4/4成功。

実画面で2点のAC不備を確認したため修正する。(1) Project削除PanelがRepository連携より前にあり設定末尾ではない。RepositoryPanelの後へ移す。(2) 最後の管理者の確認Dialogは削除ボタンdisabledのため初期focusがopener（Dialog外）に残る。初期focus対象がdisabledの場合はDialog内の閉じる等の有効操作へfocusし、trapが有効であることを確認する。新しいUI項目は増やさない。

CoordinatorのChrome tabとPreviewを使って継続確認するためWorkerはBrowser／Serverを並行操作しない。標準Web worktreeでこの2点だけを修正し、既存focus interactionと影響するrender Testを更新・実行してReportする。全体Build／30 Testの反復は不要。Coordinatorが狭い画面、前段戻り、切替と修正2点を最終確認して受入へ進める。

## Coordinator最終受入（attempt 04）

3 Pathの修正を確認しcompletedでcollect。39/39局所API・render Test、型検査・対象Lint・diff check成功、直前の警告なしBuildを継承。Chromeの実Previewで標準幅と390px、2段階確認、空欄／不一致無効・完全一致有効、前段戻り、Esc、focus trap／opener復帰、対象名付き参加者確認、最後の管理者拒否、別Projectへの切替を確認。修正後はRepository連携の後に削除Panel、最後の管理者Dialogも有効な閉じるへ初期focusし、Shift+Tabでキャンセルへ循環、Escでopener復帰を実確認。Viewportは元へ戻した。不可逆Browser操作は行わず、正式書込の成功・拒否・競合は受入済みC1／C2の実DBとC3の正式API Testへ対応付けた。C0／C1／C2はDONE。6 PathをGroupへ保全。
