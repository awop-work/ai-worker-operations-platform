# AWOP-08-04-R22: PR #78 INITIAL commit同一性と空Repository対応

- 状態：DONE
- 優先度：P0
- 見積もり：2.5人日
- 種別：PRレビュー追補
- 対応要件：`requirements/08-maps.md` §13.5、§13.7〜§13.12、`decisions/0006-w4-project-membership-and-map-version-boundaries.md` §2〜§3
- 対応AC：AWOP-08-04親TicketのAC-09、R18／R21のINITIAL coverage契約
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-R21、AWOP-10-18-C3-F3

## 目的

INITIAL解析の対象CommitをServer-ownedなAnalysisBindingの基準Commitへ固定し、空のGit Repositoryも仕様に反しない有効な初期BaselineとしてDraftから確定できるようにする。

## Group実装境界

Group ID、Integration target、Group Branchは既存のPR #78追補と同じ`AWOP-08-04-PR78-FOLLOWUP`／`main`／PR #78 Source Branchとする。R21受入後に開始し、R23とは同じParser／Draft parser境界を共有するためR22受入後にR23を開始する。R24とはWrite Scopeが重ならないため並行可能とする。

## Write Scope

- `src/local-runner/analysis-draft-parser.ts`
- `src/control-server/analysis/baseline-map-draft.ts`
- `src/control-server/persistence/baseline-draft-repository.ts`
- `tests/unit/awop-08-04-initial-baseline-contract.test.ts`
- `tests/integration/awop-08-04-version0-initial-analysis.test.ts`
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-R22/`（新規Summaryのみ）

R21の既存coverage不変条件、Generic Analyzerの意味解析、増分Draft契約、R23のunreadable File Node投影、Schema／Migration、画面／Route、既存Ticket、`implementation-tasks/EXECUTION_ORDER.md`、`package.json`は変更しない。R22とR23は同じ実装ファイルを変更するが、同時実行しない。

## 対象

- [x] INITIALでは`targetCommitSha === baseCommitSha === AnalysisBinding.baseCommitSha`を要求し、`gitTree.commitSha`も同じ値であることをRunnerとControl Serverの両方で検証する
- [x] A/B Commitが混在するDraftを、Binding claim、Draft／History、Map／Evidence／Auditの副作用前に拒否する
- [x] Git Treeが空の場合も、`analysisScope.paths`、directories／files、change proposals、Node／Edgeが空のINITIALを有効な入力として扱う。ただし解析Evidenceは既存のTask-bound契約を維持する
- [x] 空RepositoryのMapVersion、Evidence、Project-global Version進行、後続Repositoryのcarry-forwardを破綻させない
- [x] 上記の受理系・否定系をUnit／Integration Testで固定する

## 対象外

- Incremental解析のbase／target差分契約
- unreadable FileをNodeとして保持する投影変更（R23）
- `MapNode.repository_id`のSchema／Migration修正（R24）
- Generic Analyzerが空Repositoryを検出するGit取得処理の変更
- 画面／Route、PR自動Merge、外部Git操作

## 受け入れ条件

- [x] INITIALのbase、target、Git Tree commitがBindingの基準Commitと一致しない入力を、create／edit／submit／confirmの各該当経路で副作用なく拒否する
- [x] 有効なINITIALでは`targetCommitSha`と`baseCommitSha`が同一であり、Evidence summaryにも同じ検証済みmetadataが保存される
- [x] 空Git RepositoryのINITIAL DraftをParser、Draft lifecycle、confirmまで通過させ、Node／Edge 0件のMapVersionとEvidenceを作成できる
- [x] 空Repositoryを含むProjectで別Repositoryのconfirmとcarry-forwardを実行しても、既存のVersion／Repository境界を壊さない
- [x] 実差分がWrite Scope内に限定され、R18／R21の非空Repository coverageとIncremental contractを回帰させない
- [x] Ticket固有のUnit／Integration、対象Typecheck／Lint、`git diff --check`が成功する

## 検証

- [x] INITIAL base／target／Git TreeのA/B不一致、Evidence改変、副作用なし拒否のFocused Unit Test
- [x] 空RepositoryのDraft作成・提出・confirmと、空MapのDB／Transaction Integration Test
- [x] R18／R21の非空Repository coverage、Incremental transport回帰
- [x] `npm run build:spikes`
- [x] `npm run typecheck:runner`、`npm run typecheck:web`（変更範囲に応じて）
- [x] 対象ESLint
- [x] `git diff --check`

## 実装メモ

INITIALはGeneric Analyzerの現行出力どおりbaseからtargetを進めない契約として扱う。空Repositoryを「未解析」として偽のNodeや`.` Pathで埋めず、Repository全体の空集合とTask-bound Evidenceを保存する。既存のProject-owned Version 0とRepository-bound MapVersionの責務は変更しない。
