# AWOP-09-19-C19-R2-D1: Repository別構成表示と操作

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 所有Repository：awop-web
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- 対応要件：親R2、`requirements/08-maps.md` §13.7–13.9
- 対応AC：親R2のWeb操作・状態表示
- 依存：R2-D0の固定済み読取Contract。実装完了待ちではなくfixtureで先行可能

## 目的

構成画面のRepository選択にMap・状態・Draft・承認・解析開始を揃える。

## Write Scope

- `src/app/project-maps/`
- `tests/project-maps/`
- `dist/repository-map-delivery/`

## 対象

- [x] 構成エリア上部に閲覧用Repository選択を置く。全体選択肢は設けず、未解析も含む有効Repositoryを表示する。
- [x] 選択したRepositoryのMap／状態／Draftを表示し、解析開始は表示対象を引き継ぐ。開始条件に重複したRepository選択を残さない。
- [x] Admin以外も表示を切り替え可能、開始・確定は既存Admin権限を維持する。委任されたDraft編集・提出を壊さない。
- [x] 画面の初回読取・手動再取得で最新を表示し、再取得で選択を維持する。自動pollingは追加しない。選択変更時に遅延応答／旧Dialog／旧Draft操作を遮断する。

## 対象外

親R2の対象外、他画面、通常Checkout反映、Commit／Push。

## 受け入れ条件

- [x] A／B切り替えで選択とMap／Draftが一致し、未解析BにはAの内容を表示しない。
- [x] Viewerは切り替え閲覧できるが解析開始・確定できない。AdminのPOST／Draft操作が選択対象に一致する。
- [x] 手動再取得・再訪・遅延した旧応答・切替中の操作・候補解除をinteraction検証する。処理中もページ移動を妨げない。
- [x] 対象Test・型検査・Lint・diff checkを実施し、D0 exact fixtureとの整合とincremental差分を引き渡す。

## 検証

既存project-mapsのAPI・parser・render・interaction suiteを拡張する。新Libraryは追加しない。Graphの描画方式変更は今回含めない。

受入Evidence：`acceptance-artifacts/repository-maps/web-validation.json`、`web-browser-observation.json`。後者の実ブラウザはログイン切れで認証後画面を未確認。

## attempt 1のレビューと継続

Coordinatorが回収。選択切り替え、Draft参照、遅延応答の基礎はあるが、以下を同じTicketで修正する。

- `mapVersionSummary` が全体Dashboardの代表 `summary.baseline` を読み、B確定後にAを選ぶとAの確定済み構成が「なし」に見える。選択RepositoryのMap結果から確定済み情報を表示し、`getPage` から不要な全体Dashboard取得を外す。A／Bを切り替える回帰を追加する。
- `useAnalysisOptions` がViewerでも管理者専用GETを最初に呼び、403を取得失敗として表示する。閲覧者には解析開始条件の取得・再取得を出さず、Repository切り替えとMap閲覧が正常表示されることを検証する。管理者の条件取得は選択Repositoryに揃える。
- `getPage` の権限判定が読み取り失敗時にnullになることと、Draft／Runnerの取得権限を含め、選択と異なる情報を誤表示しない。既存の委任されたDraft操作を保持する。
- 最終成果は今回R2の全増分を引き渡す。通常Checkout反映、実ブラウザ／DB接続はCoordinatorが担当する。

## attempt 2の受入確認

選択したMapに基づく概要、Viewerの管理者専用GET遮断、型検査・Test 36件は確認済み。通常Webにも8ファイルの同一Sourceを反映した。最後に「Bを選択したまま最新状態を再取得すると、GETにもBを指定し、Bの最新保存結果を表示する」interaction回帰を既存Suiteへ追加する。Viewerの再取得でも管理者専用GETを発行しないことを同じCaseで確認する。通常Web SourceはCoordinatorが反映済みのため変更せず、検証済みTestと更新された最終checksumを引き渡す。

## attempt 3の受入確認

追加回帰は通過したが、`CURRENT`／`INITIAL_ANALYSIS` を状態欄に英字のまま表示する。Repository Viewの状態を自然な日本語へ変換し、既存の `READY`／`RUNNING` などの開始条件表示を維持する。またWeb parserでAPI契約と同様に `DRAFT_REVIEW` とDraft参照の有無を整合検証する。追加回帰の初期状態は `DRAFT_REVIEW` なのにDraft参照がnullで、実APIでは返り得ないため、解析中のB（`INITIAL_ANALYSIS`、Draftなし、Mapなし）から保存済みB（`CURRENT`、Mapあり）への手動再取得に直す。対象Unit／interaction、型検査、Lintを確認し、R2累積差分を引き渡す。

## 固定読取契約

D0 `dist/repository-map-delivery/README.md`、`responses.json`、`response.schema.json` を正確なfixtureとして読む。初回 `GET /api/projects/:projectId/maps?view=repository`、明示選択 `GET /api/projects/:projectId/maps?repositoryId=:id`。旧Map payloadに `repositoryView: { repositories: [{ repositoryId, repositoryName, baseBranch }], selectedRepositoryId: string|null, analysisStatus: UNINITIALIZED|CURRENT|INITIAL_ANALYSIS|DRAFT_REVIEW, draft: { baselineDraftId, analysisBindingId, status: DRAFT|SUBMITTED, baseMapRootVersion, version }|null }` を追加する。Map arraysは選択Repositoryのみ。未解析はrootがv1以上でもEMPTY。無効な明示対象403、query不正400、取得失敗503、no-store。

下書きIDはこのselected responseから取得し、既存Draft GETで内容を取得してRepository／binding一致を検証する。旧dashboard summaryから他RepositoryのDraftを選ばない。解析条件GET／POSTは既存管理者専用endpointを使いselected Repositoryを必ず渡す。Root versionは内部共通のまま、未解析対象に他Repositoryの構成を表示しない。
