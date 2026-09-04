# AWOP-08-04-R13: PR #78 初期Baseline入力契約の全Repository固定

- 状態：READY
- 優先度：P0
- 見積もり：1人日（PR再レビュー追補）
- 種別：PRレビュー追補
- 対応要件：`requirements/08-maps.md` §13.7、§13.12、`requirements/09-interface-and-artifacts.md` §16.4
- 対応AC：AWOP-08-04親TicketのAC-09
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-R9、AWOP-08-04-R10、AWOP-08-04-R11、AWOP-08-04-R12

## 目的

初期解析のBaseline DraftをRepository全体の新規スナップショットとして扱い、増分解析用の範囲や変更操作を初期Baselineへ混入させない。

## Group実装境界

Group ID、Integration target、Group BranchはR9〜R12と同じ`AWOP-08-04-PR78-FOLLOWUP`／`main`／PR #78専用Branchとする。R9〜R12の受入後、R14と並列に同じGroup Branch上で実装する。R15が共有するParser契約は本Ticketの受入後にのみ変更できる。

## Write Scope

- `src/control-server/analysis/baseline-map-draft.ts`
- `tests/unit/awop-08-04-initial-baseline-contract.test.ts`（新規）
- `implementation-tasks/summaries/AWOP-08-04-R13/`（新規Summaryのみ）

`src/control-server/analysis/generic-analyzer.ts`、増分用`MapChangeSetDraft`契約、R14／R15の永続化・Schema・Migration、既存Ticket状態、`EXECUTION_ORDER.md`は変更しない。

## 対象

- [ ] `analysisMode = INITIAL` の`analysisScope.kind`を`REPOSITORY`だけに限定し、`CHANGED_PATHS`を拒否する
- [ ] 初期BaselineのNode／Edge操作を`ADD`だけに限定し、`MODIFY`、`DELETE`、`RENAME`を拒否する
- [ ] 初期BaselineのNodeに`previousPath`を指定できない（`null`を含む）ようにする
- [ ] 上記境界の受理系と否定系を、既存の増分Draft契約を変更せずUnit Testで固定する

## 対象外

- 増分解析の`CHANGED_PATHS`、`MODIFY`、`DELETE`、`RENAME`の仕様変更
- 初期解析のTask／Evidence永続化、Map投影状態、Migration、Runner Transportの変更（R14／R15）
- Analyzer本体、画面／Route、PRの自動Merge

## 受け入れ条件

- [ ] Repository全体を表す`INITIAL` DraftだけがParserを通過し、初期解析に増分範囲を持ち込めない
- [ ] 初期Draftの全Node／Edge操作が`ADD`で、`previousPath`が存在する入力を副作用なく拒否する
- [ ] 増分用の既存`MapChangeSetDraft`とGeneric Analyzerの出力契約を変更していない
- [ ] 受理系・各否定系のFocused Unit Test、対象Typecheck、Lint、`git diff --check`が成功する

## 検証

- [ ] `npm run build:spikes`と`dist/spikes`上の新規Focused Unit Test
- [ ] `npm run typecheck:web`
- [ ] 対象ESLint
- [ ] `git diff --check`

## 実装メモ

初期解析は`requirements/08-maps.md` §13.12のRepository全体解析、増分解析は変更Fileと周辺Nodeの再解析として境界を分ける。既存の共通Parserを初期解析の都合で緩めたり、互換処理を残したりしない。
