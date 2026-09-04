# AWOP-08-04-R18: PR #78 Runner EvidenceとINITIAL coverageの不変性

- 状態：BACKLOG
- 優先度：P0
- 見積もり：2人日
- 種別：PRレビュー追補
- 対応要件：`requirements/08-maps.md` §13.7〜§13.12、`requirements/09-interface-and-artifacts.md` §16.3〜§16.4、ADR 0006 §2〜§3
- 対応AC：AWOP-08-04親TicketのAC-09、R13のRepository-wide初期Baseline契約
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-R17

## 目的

Runnerが生成した初期解析metadataをDraft編集で書き換えられないようにし、Evidence、解析範囲、Node／EdgeのcoverageをControl Server側で一貫して検証する。INITIAL Draftが`kind=REPOSITORY`と自己申告するだけで部分スナップショットを確定できないようにしつつ、§13.8で許可された表示名・責務などの軽微な編集は維持する。

## Group実装境界

Group ID、Integration target、Group BranchはR9〜R17と同じ`AWOP-08-04-PR78-FOLLOWUP`／`main`／PR #78専用Branchとする。R17のRepository-scoped Node変更を受入した後、R18を単独dispatchする。R18とR19のWrite Scopeは同時に実行しない。

## Write Scope

- `src/control-server/analysis/baseline-map-draft.ts`
- `src/control-server/persistence/baseline-draft-repository.ts`
- `src/local-runner/analysis-draft-transport.ts`（INITIAL scope／metadataの最小整合変更だけ）
- `tests/unit/awop-08-04-initial-baseline-contract.test.ts`
- `tests/integration/awop-08-04-baseline-draft-persistence.test.ts`
- `tests/integration/awop-08-04-version0-initial-analysis.test.ts`（初期coverage回帰だけ）
- `implementation-tasks/summaries/AWOP-08-04-R18/`（新規Summaryのみ）

Generic Analyzerの増分契約、Task／Evidence schemaの緩和、Source本文／Raw Logの保存、画面／Route、既存Migration、既存Ticket状態、親Ticket、`EXECUTION_ORDER.md`は変更しない。R18はR17受入後の現行Schema／Parserを前提にし、R19が同じRepository lifecycle境界を変更するため、R18実行中はR19をdispatchしない。

## 対象

- [ ] INITIAL Draftのtop-level analyzer metadataと各`evidence[].summary`のanalyzer ID、Interface／Version、Mode、base／target Commit、Git Treeを相互検証する
- [ ] `analyzedPathCount`、`changeCount`、`unsupportedFormatCount`、`unconfirmedItemCount`を、解析範囲と対応配列／Nodeの実数と照合する。重複・欠落・`REPOSITORY`だけの自己申告を通さない
- [ ] Draftの作成後、解析担当者がEvidence summary、解析範囲、Node／Edge、Object metadataを編集・提出・confirm入力で変更できないようにする。表示名・責務など仕様上許可された軽微な編集は維持する
- [ ] Generic Analyzerの実際のINITIAL出力（Repository相対Pathの配列）とControl ServerのDraft契約を一致させ、`paths:["."]`のような部分coverageを有効なRepository-wide証拠として扱わない
- [ ] 既存のTask／Project／Repository／Runner bindingとconfirm Transaction rollbackを維持する

## 対象外

- RepositoryごとのCanonical Node ID設計（R17）
- 増分解析の範囲、変更操作、Map Change Set、Supervisorの意味判断
- 新しいSource取得API、署名方式、Analyzerの意味解析、画面／Route
- Bindingのレビュー期間延長／TTL lifecycle（R19）
- 既存Migrationの編集、PR自動Merge

## 受け入れ条件

- [ ] evidence-onlyの`baseCommitSha`変更、count-onlyの変更、analyzer-onlyの変更を、create／edit／submit／confirmの該当経路で副作用なく拒否する
- [ ] Node削除、Edge削除、解析範囲の置換などの部分Draft編集を拒否し、編集前のDraft／History／Map／Evidence／Auditに部分Commitを残さない
- [ ] 有効な表示名・責務の編集は成功し、confirm後に保存されるRunner由来のsafeSummary／Digest、Task、Runner、MapVersion provenanceが入力改変値ではなく検証済みbindingと一致する
- [ ] Generic Analyzerの非空Repository Treeを用いたINITIAL Draftが通過し、scope path集合、Node、unsupported／unconfirmed項目、Evidence countの整合をDB query／Unit Testで確認できる
- [ ] R13の増分契約回帰、R14のNode `ACTIVE`投影、R15のTask／Evidence provenance、R16のlifecycle Fixtureを回帰させない
- [ ] 対象Unit／Integration、対象Typecheck／Lint、`git diff --check`が成功する

## 検証

- [ ] INITIAL metadata相互不一致、count不一致、scope／Node欠落、evidence-only／count-only／analyzer-only編集の否定系Focused Test
- [ ] 表示名・責務だけを編集できる既存lifecycle回帰
- [ ] `npm run typecheck:web`、`npm run typecheck:runner`（変更時）
- [ ] 対象ESLint
- [ ] `git diff --check`
- [ ] 必要なDB IntegrationはCoordinatorがR18最終Snapshotで専用`awop_test`へ実行する

## 実装メモ

Generic AnalyzerはINITIAL時にGit Treeの各Entry Pathを`analysisScope.paths`へ出力する一方、現行Server Parserは`kind=REPOSITORY`と任意のPath配列だけを検査し、Evidence summaryの重複metadataも独立に受理している。Control ServerへSource本文を送らない契約は維持し、Serverで検証可能なPath集合・配列数・Runner bindingを不変にする。構造変更を必要とする場合は解析担当者のDraft編集へ混ぜず、既存のSupervisor境界へ送る。

## Coordinator受入記録

- [ ] Worker Report、実差分、Acceptance Criteria、局所Validationを確認する
- [ ] evidence-only／count-only／analyzer-only改変と部分Node削除を、実DBまたは同等のTransaction Harnessで拒否することを確認する
- [ ] R18受入後にR19をREADYへ進める
