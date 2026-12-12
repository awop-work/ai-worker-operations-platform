# AWOP-08-04-R21: PR #78 INITIAL coverage validator分割回帰

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 種別：Integration Follow-up
- 対応要件：`requirements/08-maps.md` §13.7〜§13.12、`requirements/09-interface-and-artifacts.md` §16.3〜§16.4、`decisions/0006-w4-project-membership-and-map-version-boundaries.md` §2〜§3
- 対応AC：AWOP-08-04親TicketのAC-09、R18のINITIAL coverage不変性
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-R20、AWOP-10-18-C3-F3

## 目的

`main`のAnalyzer責務分割（`096567c`）をPR #78へ取り込んだ後、新しい`src/local-runner/analysis-draft-parser.ts`がR18で導入したINITIAL coverage validatorを保持せず、`analysisScope`、Git Tree、directories／files、change proposalsの不整合を受理する回帰が発生した。R18のfail-closedなRunner Evidence／Repository-wide coverage契約を維持したまま、分割後のParserへvalidatorを復元する。

## Group実装境界

Group ID、Integration target、Group BranchはR9〜R20と同じ`AWOP-08-04-PR78-FOLLOWUP`／`main`／PR #78 Source Branchとする。R20受入後にR21を単独dispatchする。

## Write Scope

- `src/local-runner/analysis-draft-parser.ts`
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-R21/`（新規Summaryのみ）

既存のR18／R20 Ticket、R18の既存Regression Test、Generic Analyzerの増分契約、`src/control-server/analysis/*`、Schema／Migration、画面／Route、親Ticket、`implementation-tasks/EXECUTION_ORDER.md`、`package.json`は変更しない。分割Facadeの公開ExportとIncremental contractは維持し、他のRefactor Scopeを拡張しない。

## 対象

- [x] INITIAL時に`analysisScope.kind=REPOSITORY`であること、scope path集合がGit Tree Entry集合と完全一致することを検証する
- [x] `gitTree`のcommit／tree identity、directories／filesの型別partition、重複、集合一致を検証する
- [x] INITIALのchange proposalが各Tree Entryと一致する`ADD` proposalで完全被覆され、`previousPath`やmetadata不一致を拒否することを復元する
- [x] unsupported／unconfirmed項目のpath重複・対象Entry種別・存在整合を検証する
- [x] R18の既存TestとIncremental MapChangeSetDraft／transport contractを回帰させず、分割後の公開Facadeを維持する

## 対象外

- Generic AnalyzerのGit取得・解析意味・Incremental diff契約の変更
- R17のRepository-scoped Node、R18のEvidence契約、R19のBinding TTL、R20のMapNode Schema契約Fixtureの変更
- DraftのServer persistence、Schema／Migration、画面／Route、外部Git操作、PR自動Merge
- 既存Testの期待値を緩和してCI失敗を隠す変更
- Repository全体Full Checkの子Ticket内での機械的な再実行（最終Integration GateはCoordinatorが担当する）

## 受け入れ条件

- [x] R18の既存`validates the complete Generic Analyzer INITIAL tree before transport`が、partial scope、partial Git Tree、partial change proposalを拒否して成功する
- [x] INITIALのscope／Tree／partition／proposal／unsupported／unconfirmed coverage不変条件が、分割前と同じfail-closed境界で維持される
- [x] Incremental transport、privacy／raw source拒否、既存のAnalyzer／Draft contractを回帰させない
- [x] 実差分がWrite Scope内に限定され、Schema／Migration、他のProduct code、既存Testの期待値変更がない
- [x] Ticket固有のUnit／Build／Typecheck／Lint、`git diff --check`が成功する

## 検証

- [x] `npm run build:spikes`
- [x] `node --test dist/spikes/tests/unit/awop-08-04-initial-baseline-contract.test.js`
- [x] `npm run typecheck:runner`
- [x] `npm run typecheck:spikes`
- [x] 対象Parser／R18関連Unit TestのESLint
- [x] `git diff --check`
- [x] R21受入後のRepository-wide `npm run check`はCoordinatorが最終Snapshotで一度実行する

## 実装メモ

現在のPR HEAD `9683781`で`npm run check`を実行すると、`dist/spikes/tests/unit/awop-08-04-initial-baseline-contract.test.js`の`validates the complete Generic Analyzer INITIAL tree before transport`が、partial scope／Tree／change proposalのいずれかで例外を期待した箇所で`Missing expected exception`となる。R18受入時のvalidatorは`5bb4638`以前の`analysis-draft-transport.ts`に存在し、Analyzer責務分割時に新Parserへ移送されなかった。既存のR18否定系を維持し、R18 validatorの最小復元以外の仕様変更、raw source／Credential／local pathの保存を追加しない。

## Coordinator受入記録

- [x] Worker Report、実差分、Acceptance Criteria、局所Validationを確認する
- [x] R18のINITIAL coverage不変性とIncremental contract維持を確認する
- [x] R21受入後にRepository-wide `npm run check`を実行し、PR #78のCI再実行へ反映する
