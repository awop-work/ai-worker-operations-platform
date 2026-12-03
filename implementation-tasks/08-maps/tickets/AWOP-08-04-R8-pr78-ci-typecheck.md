# AWOP-08-04-R8: PR #78 Typecheck失敗修正

- 状態：DONE
- 優先度：P0
- 見積もり：0.25人日（テストfixtureの型整合）
- 種別：PR CI追補
- 対応要件：`requirements/08-maps.md` 節13.6〜13.9
- 対応AC：AWOP-08-04親TicketのAC-09、20.1共通安全確認
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-R7

## 目的

PR #78のTypecheckで発生している、初期解析Runner binding単体テストのfixture入力型不一致を修正する。公開済みの`InitialAnalysisStartInput`契約にテストfixtureを合わせ、Product codeの入力境界や実行時挙動は変更しない。

## Write Scope

- `tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts`
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-R8/`（新規Summaryのみ）

作業対象BranchはPR #78の発生元Head Branchとする。`src/`、Schema／Migration、他のTest、既存Summary、Ticket status、`EXECUTION_ORDER.md`は変更しない。

## 対象

- [x] `InitialAnalysis.start`の入力型とfixtureの型不一致を確認する
- [x] fixtureだけを公開済み入力型へ整合させ、型のないcast・`any`・Product APIの拡張を追加しない
- [x] Typecheckと対象単体テスト、`git diff --check`を実行してSummaryへ記録する

## 対象外

- Product code、公開API、Runtime validation、Schema／Migrationの変更
- Typecheck失敗と無関係なLint warningやRepository全体回帰の修正
- PRの自動Merge、Force Push、別PRの修正

## 受け入れ条件

- [x] `tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts`が`InitialAnalysis.start`の入力契約と静的に整合する
- [x] `npm run typecheck:spikes`が成功する
- [x] 対象単体テストが成功し、既存の認可・Runner binding境界を変更していない
- [x] 変更PathがWrite Scope内だけで、`git diff --check`が成功する

## 検証

- [x] `npm run typecheck:spikes`
- [x] `npm run build:spikes && node --test dist/spikes/tests/unit/awop-08-04-initial-analysis-runner-binding.test.js`
- [x] `git diff --check`

## Coordinator Review

Worker-1のattempt-01 Report／Summaryと実差分を確認し、`_collect AWOP-08-04-R8`を実行した。変更は公開済み`InitialAnalysisStartInput`のtype-only importとfixture戻り値型の2行に限定され、Product code、公開API、認可・Runner binding境界は変更されていない。Write Scope外の変更はなく、Blockerもない。

同じPR HeadでCoordinatorが`npm run typecheck`、生成物を掃除した後の`npm run test`、`npm run build`を実行し、いずれも成功した。Testは564件中515件pass、49件skip、fail 0だった。BuildはNext.jsの既存Edge Runtime warningのみで終了コード0だった。R8のAcceptance CriteriaとPR #78のCI修正条件を満たすため、Ticketを受入可能と判断する。

## 実装メモ

CoordinatorがPR #78 Head `147e5c3`で`npm run typecheck`を再現し、`tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts`の4箇所で`Record<string, unknown>`を`InitialAnalysisStartInput`へ渡すTS2345を確認した。`src/control-server/analysis/initial-analysis.ts`は入力契約を既にexportしているため、テストfixtureの戻り値型をその契約へ合わせる最小修正を行う。
