# AWOP-06-01-C0-F1: PR #83 C0 Eligibility Test型整合追補

- 状態：DONE
- 優先度：P0
- 見積もり：0.5人日（CI失敗追補。C0の標準工数へ二重計上しない）
- 種別：CI失敗追補
- 親チケット：AWOP-06-01
- 対象Ticket：AWOP-06-01-C0
- 対象PR：#83
- 依存：AWOP-06-01-C0

## Group実行Context

- Canonical Group：`AWOP-06-01`
- Integration target：`main`
- Base SHA：`4059a1387b6651b3dde48fe78cc78236e063b136`
- Group Branch：`awop-06-01-group`
- Group Worktree：Repository root worktree
- Branch owner：Coordinator
- Dispatch時点のHead：`5e84b30cb22b2929a82c8cf78549c9ac87ea32cd`
- PR：[#83](https://github.com/ka-akehi/ai-worker-operations-platform/pull/83)

## 目的

PR #83のUnit Test、Typecheck、Buildで検出されたC0 Test fixtureの型エラーを、既存のEligibility契約と実行時期待値を変えずに修正する。AWOP-06-01-C0の実装成果と受入状態は変更せず、PRのRepository-wide CIを再び通過できる型安全なTest入力へ追随させる。

## CI失敗の対象

- Unit Test run `590` のjob `101351199554`で、`tests/unit/awop-06-01-eligibility-input-predicate.test.ts`のfixtureにある裸の`restoreGeneration: 1`が`RestoreGeneration`へ代入できない。
- Typecheck run `590` のjob `101351199352`で、同Testの同じブランド型エラーと、Conflictの否定系fixtureをtable-drivenに差し替える箇所のunion型不整合が検出された。
- Build run `590` のjob `101351199255`でも、spikes compiled targetで上記2件が検出された。Webの`node:crypto` Edge Runtime報告は本TicketのTest fixture Scopeへ混在させず、修正後HeadのCIで独立に再確認する。

## Write Scope

- `tests/unit/awop-06-01-eligibility-input-predicate.test.ts`（上記2件のfixture型整合に必要な最小修正だけ）
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-01-C0-F1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

AWOP-06-01-C0のProduct Source、C0／C1／I1の既存Test期待値、公開Contract、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`package.json`、tsconfig、PR設定、`main`は変更しない。C0のAcceptance Criteriaを緩和せず、Conflict判定やRestore Generation契約を変更しない。Write Scope外のBuild／Edge Runtime問題が再現した場合は実装を広げず、Coordinatorへ返す。

## 対象

- [x] 既存の`parseRestoreGeneration`または同等の共有Contract生成関数を使い、Test fixtureの`RestoreGeneration`ブランド型を正しく生成する
- [x] Conflictの`RECHECK_REQUIRED`否定系fixtureを`ConflictEligibilityResult`の既存unionに適合させ、`requiresReevaluation: true`と既存のstale／reservation reason codeを含む型安全な入力にする
- [x] Contract不整合を隠す`as never`などの型抑制を追加せず、Testの検査対象と期待値を変更しない

## 受け入れ条件

- [x] `npm run typecheck:spikes`が成功し、PR #83で報告されたC0 Test fixtureのTSエラー2件が解消する
- [x] `npm run build:spikes:compiled`が成功する
- [x] C0の表駆動Unit Test 3件が成功し、正常系・全否定系・決定性／非変更性の検査を維持する
- [x] 変更がTest fixtureの型整合に限定され、Product Source、公開Contract、実行時挙動、C0のAcceptance Criteriaを変更していない
- [x] 変更がWrite Scope内で、`git diff --check`が成功する

## 検証

- [x] `npm run typecheck:spikes`
- [x] `npm run build:spikes:compiled`
- [x] `JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-06-01-eligibility-input-predicate.test.ts`
- [x] `npx eslint tests/unit/awop-06-01-eligibility-input-predicate.test.ts`
- [x] `git diff --check`

## Coordinator Review

2026-09-06、attempt-01のReport、Summary、実差分、Acceptance Criteriaを突合した。変更は対象Test fixtureと本Ticket用Summaryだけで、`parseRestoreGeneration(1)`によるブランド型生成、既存unionに適合するstale Conflict fixture、不要なsession fieldsの除去を確認した。Product Source、公開Contract、既存Test期待値、C0／C1／I1、`main`は変更していない。

Coordinator独立確認で`npm run typecheck:spikes`、`npm run build:spikes:compiled`、C0 Unit Test 3件、対象ESLint、`git diff --check`がすべて成功した。F1の局所Acceptance Criteriaを満たすため、Ticketを`DONE`へ受入する。PR #83修正後HeadのGitHub CIは親AWOP-06-01の最終Integration Gateとして別途確認する。

修正後Head `8ea889ed4c138daf65e8789d7a52b9f64eb74865`のGitHub Actions run 592で、Lint／Typecheck／Build／Unit Testがすべて成功した。F1が対象としたPR CI失敗は解消済みである。
