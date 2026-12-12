# AWOP-08-04-R16: PR #78 R15契約追随のBaseline Draft lifecycle Fixture

- 状態：DONE
- 優先度：P0
- 見積もり：0.5人日
- 種別：Integration Follow-up
- 対応要件：`requirements/08-maps.md` 節13.8、節13.11〜13.12、`decisions/0006-w4-project-membership-and-map-version-boundaries.md` §2
- 対応AC：AWOP-08-04親TicketのAC-09、R15のBaseline Draft入力契約回帰
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-R15

## 目的

R15で初期Baseline Draftに`taskId`と非空の解析Evidence metadataを必須化した結果、既存のBaseline Draft lifecycle Unit Test Fixtureが旧入力（`taskId`欠落、`evidence`空配列）のまま残り、最終`npm run check`で2件失敗した。R15のfail-closed契約を弱めず、既存Fixtureを現行の初期Baseline入力契約へ追随させ、Repository全体回帰を解消する。

## Write Scope

- `tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts`
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-R16/`（新規Summaryのみ）

既存のR15 Product code、Schema／Migration、R15 Ticket、親Ticket、`implementation-tasks/EXECUTION_ORDER.md`、他のTest／Fixture、`package.json`は変更しない。同時進行TicketとのWrite Scope重複を作らない。

## 対象

- [x] `baselineContent()`が現行INITIAL Baseline契約に適合する有効な`taskId`と解析Evidence metadataを持つ
- [x] 既存のDraft作成・編集・提出・Project Admin限定confirm・ProjectContext／version受渡し検証を維持する
- [x] legacy display-only／unknown fieldの拒否など既存の否定系を維持する
- [x] 増分`MapChangeSetDraft`の任意Task／Evidence契約とProduct parserを変更しない

## 対象外

- R15の初期解析Task binding、Evidence persistence、MapVersion provenanceのProduct code変更
- 初期Baseline parserの必須条件を緩和する後方互換処理
- 増分解析契約、Draft lifecycle実装、画面／Route、Schema／Migrationの変更
- Repository全体Full Checkの子Ticket内での機械的な再実行（最終Integration GateはCoordinatorが担当する）

## 受け入れ条件

- [x] `tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts`のR15導入後の2件の失敗が、Fixture更新だけで解消する
- [x] Draft lifecycleの認可、Admin限定confirm、trusted ProjectContext、expected version受渡しの全テストが成功する
- [x] legacy／unknown contentの否定系が成功し、Baseline parserの必須契約を迂回していない
- [x] 実差分がWrite Scope内に限定され、既存のR15 Product code／Migrationへ変更がない
- [x] Ticket固有の局所Validationと`git diff --check`が成功する

## 検証

- [x] `npm run build:spikes`
- [x] `node --test dist/spikes/tests/unit/awop-08-04-baseline-draft-lifecycle.test.js`
- [x] `npm run typecheck:spikes`
- [x] 対象Unit TestのESLint
- [x] `git diff --check`

## 実装メモ

有効なFixture値は、既存の`tests/unit/awop-08-04-initial-baseline-contract.test.ts`およびR15のSummary／Testで確認できる現行契約に合わせる。Fixtureの解析Evidenceは許可済みのmetadataだけを使い、Source本文、Credential、Raw Log、絶対Pathを追加しない。今回の失敗はR15の契約変更に対する呼出側Fixtureの更新漏れであり、外部Blockerではない。

## Coordinator Review

2026-09-05: attempt-01の`completed` Reportを確認し、`_collect AWOP-08-04-R16`を実行した。実差分は本TicketのFixtureとSummaryだけで、R15のProduct code／Schema／Migration、他のTest／Fixture、Coordinator管理Pathは変更されていない。

WorkerおよびCoordinatorの局所Validationで、`npm run build:spikes`、Baseline Draft lifecycle Unit 5/5、`npm run typecheck:spikes`、対象ESLint、`git diff --check`の成功を確認した。FixtureはR15のINITIAL `taskId`／非空解析Evidence契約へ適合し、認可、Admin限定confirm、trusted ProjectContext／expected version、legacy／unknown content拒否を回帰させていない。Repository-wide `npm run check`はR16後の最終Integration GateとしてCoordinatorが実行する。

R16後の最終`npm run check`は成功した。全575 Testが526 passed／0 failed／49 skippedで、Lint／Typecheck／Test／Buildを完了した。file-size Warning 2件、既存Lint Warning 1件、Next.jsの既存Edge Runtime Warning 1件はあるが、Errorはない。PR CI、PR Head更新後のCI確認、main統合後の親AC-09再確認は引き続き未実施である。
