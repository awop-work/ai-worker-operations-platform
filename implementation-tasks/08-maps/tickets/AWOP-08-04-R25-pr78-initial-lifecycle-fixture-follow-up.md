# AWOP-08-04-R25: PR #78 INITIAL lifecycle Fixture追随

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 種別：PRレビュー追補
- 対応要件：`requirements/08-maps.md` §13.5、§13.7〜§13.12
- 対応AC：AWOP-08-04親TicketのAC-09、R22のINITIAL commit同一性契約
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-R22

## 目的

R22で正式化したINITIALの`baseCommitSha === targetCommitSha`契約へ、既存Baseline Draft lifecycle Unit Fixtureを追随させる。Production contractを緩めず、CIで発生した3件のFixture失敗を解消する。

## Group実装境界

Group ID、Integration target、Group Branchは既存のPR #78追補と同じ`AWOP-08-04-PR78-FOLLOWUP`／`main`／PR #78 Source Branchとする。R22受入後に開始でき、R26とはWrite Scopeが分離している。

## Write Scope

- `tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts`
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-R25/`（新規Summaryのみ）

Production code、R22のcommit同一性実装、R23／R24、他のFixture、画面／Route、`package.json`、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。

## 対象

- [x] lifecycleの正常系／期限経過系／trusted ProjectContext系Fixtureで、top-levelとEvidence summaryのbase／targetを同一値へ更新する
- [x] R22の入力拒否契約を迂回するためにProduction validatorを緩めない
- [x] legacy display-only／unknown content、権限境界、Audit／Version期待値を維持する

## 対象外

- INITIALの業務契約変更
- Local Runner transport（R26）
- Schema／Migration、実DB操作、外部Git操作

## 受け入れ条件

- [x] `awop-08-04-baseline-draft-lifecycle.test.ts`の既存3失敗が解消し、正常系・否定系全件が成功する
- [x] R22のbase／target同一性をテストFixture側で表現し、Production codeは変更しない
- [x] 実差分がWrite Scope内に限定され、既存lifecycle権限／Audit／Version契約を回帰させない
- [x] Ticket固有Test、対象Typecheck／Lint、`git diff --check`が成功する

## 検証

- [x] `npm run build:spikes`
- [x] `node --test dist/spikes/tests/unit/awop-08-04-baseline-draft-lifecycle.test.js`
- [x] 既存Baseline contractのFocused Unit Test
- [x] 対象ESLint
- [x] `git diff --check`

## 実装メモ

失敗原因はR22の仕様変更ではなく、旧Fixtureが意図的でないbase／target不一致を残していたことにある。Fixtureのmetadataだけを更新し、commit不一致を受理する後方互換処理は追加しない。

## Coordinator受入記録（2026-09-05）

Workerの実差分、Summary、Write Scopeを確認した。lifecycle Fixtureのtop-level／Evidence summaryだけをR22のINITIAL commit同一性へ追随させ、Production code、権限、Audit、Version契約は変更されていないことを確認した。Coordinator側でLifecycle 6件、INITIAL contract 15件、spikes build／typecheck、対象Lint、`git diff --check`が成功したため、R25を`DONE`として受け入れた。
